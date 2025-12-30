import { getAccessToken } from './auth';
import axios from 'axios';
import axiosRetry from 'axios-retry';
import { config } from './config';
import { query, transaction } from './db';
import pino from 'pino';
import { upsertInvoice, deleteInvoice } from './services/invoiceService';

axiosRetry(axios, { retries: 3, retryDelay: axiosRetry.exponentialDelay });
const logger = pino({ level: config.logLevel });

async function fetchChanges(since: string, accessToken: string) {
  const url = `https://sandbox-quickbooks.api.intuit.com/v3/company/${encodeURIComponent(config.qbo.realmId)}/cdc?entities=Invoice&changedSince=${encodeURIComponent(since)}`;
  const resp = await axios.get(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } });
  return resp.data;
}

async function fetchInvoiceById(id: string, accessToken: string) {
  const url = `https://sandbox-quickbooks.api.intuit.com/v3/company/${encodeURIComponent(config.qbo.realmId)}/invoice/${encodeURIComponent(id)}`;
  const resp = await axios.get(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }).catch(() => null);
  if (!resp) return null;
  // Return the invoice object regardless of whether it's wrapped
  return resp.data?.Invoice || resp.data?.QueryResponse?.Invoice?.[0] || resp.data;
}

export async function runDelta() {
  const token = await getAccessToken();
  const rows = await query<{ LastSyncTimestamp: Date }>("SELECT TOP 1 LastSyncTimestamp FROM dbo.SystemConfig");
  const lastSync = rows && rows[0] && rows[0].LastSyncTimestamp ? rows[0].LastSyncTimestamp.toISOString() : new Date(0).toISOString();
  const changes = await fetchChanges(lastSync, token);
  const invoiceChanges = changes && changes.CdcResponse && changes.CdcResponse.QueryResponse && changes.CdcResponse.QueryResponse.Invoice ? changes.CdcResponse.QueryResponse.Invoice : [];
  for (const c of invoiceChanges) {
    if (c.Summarize === 'Deleted' || c.status === 'Deleted') {
      await deleteInvoice(c.Id);
      logger.info({ id: c.Id }, 'Deleted invoice');
    } else {
      logger.info({ id: c.Id }, 'Invoice changed - fetching full details for upsert (nuke & pave)');
      // Fetch full invoice
      const invoice = await fetchInvoiceById(c.Id, token);
      if (!invoice) {
        logger.warn({ id: c.Id }, 'Could not fetch full invoice details');
        continue;
      }
      const header = {
        QboId: String(invoice.Id),
        TxnDate: invoice.TxnDate || null,
        CustomerId: invoice.CustomerRef?.value || null,
        TotalAmt: invoice.TotalAmt || 0,
        MetaData_LastUpdatedTime: invoice.metaData ? invoice.metaData.LastUpdatedTime : null
      };
      const lines = (invoice.Line || []).map((l: any) => ({
        LineId: String(l.Id || `${invoice.Id}-${Math.random().toString(36).slice(2,8)}`),
        InvoiceQboId: String(invoice.Id),
        ItemId: l.SalesItemLineDetail?.ItemRef?.value || null,
        ItemName: null,
        Qty: l.SalesItemLineDetail?.Qty || null,
        Amount: l.Amount || null
      }));
      const { upsertInvoice } = await import('./services/invoiceService');
      await upsertInvoice(header, lines);
    }
  }
  // Update LastSyncTimestamp on success (atomic)
  const { updateLastSync } = await import('./services/systemConfig');
  await updateLastSync(new Date());
}

if (require.main === module) {
  runDelta().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
