import { getAccessToken } from './auth';
import axios from 'axios';
import axiosRetry from 'axios-retry';
import { config } from './config';
import { query, transaction } from './db';
import pino from 'pino';

axiosRetry(axios, { retries: 3, retryDelay: axiosRetry.exponentialDelay });
const logger = pino({ level: config.logLevel });

async function fetchInvoicesPage(start: number, maxResults: number, accessToken: string) {
  const q = `SELECT * FROM Invoice STARTPOSITION ${start} MAXRESULTS ${maxResults}`;
  const url = `https://sandbox-quickbooks.api.intuit.com/v3/company/${encodeURIComponent(config.qbo.realmId)}/query?query=${encodeURIComponent(q)}`;
  const resp = await axios.get(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } });
  return resp.data;
}

export async function runHistory(limit?: number) {
  const token = await getAccessToken();
  const pageSize = config.sync.pageSize;
  let start = 1;
  let totalProcessed = 0;
  while (true) {
    const page = await fetchInvoicesPage(start, pageSize, token);
    const invoices = page.QueryResponse && page.QueryResponse.Invoice ? page.QueryResponse.Invoice : [];
    if (!invoices || invoices.length === 0) break;
    for (const inv of invoices) {
      logger.info({ invoiceId: inv.Id }, 'Fetched invoice');
      // Parse header and lines
      const header = {
        QboId: String(inv.Id),
        TxnDate: inv.TxnDate || null,
        CustomerId: inv.CustomerRef?.value || null,
        TotalAmt: inv.TotalAmt || 0,
        MetaData_LastUpdatedTime: inv.metaData ? inv.metaData.LastUpdatedTime : null
      };
      const lines = (inv.Line || []).map((l: any) => ({
        LineId: String(l.Id || `${inv.Id}-${Math.random().toString(36).slice(2,8)}`),
        InvoiceQboId: String(inv.Id),
        ItemId: l.SalesItemLineDetail?.ItemRef?.value || null,
        ItemName: null,
        Qty: l.SalesItemLineDetail?.Qty || null,
        Amount: l.Amount || null
      }));
      // upsert via service
      const { upsertInvoice } = await import('./services/invoiceService');
      await upsertInvoice(header, lines);

      totalProcessed++;
      if (limit && totalProcessed >= limit) break;
    }
    if (limit && totalProcessed >= limit) break;
    if (invoices.length < pageSize) break;
    start += invoices.length;
  }
  logger.info({ totalProcessed }, 'History load complete');
}

if (require.main === module) {
  const arg = process.argv[2];
  const limit = arg ? Number(arg) : undefined;
  runHistory(limit).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
