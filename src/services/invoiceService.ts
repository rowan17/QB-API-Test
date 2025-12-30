import { poolPromise, sql } from '../utils/pool';

export interface InvoiceLineInput {
  LineId: string;
  InvoiceQboId: string;
  ItemId?: string | null;
  ItemName?: string | null;
  Qty?: number | null;
  Amount?: number | null;
}

export interface InvoiceHeaderInput {
  QboId: string;
  TxnDate?: string | null;
  CustomerId?: string | null;
  TotalAmt?: number | null;
  MetaData_LastUpdatedTime?: string | null;
}

export async function upsertInvoice(header: InvoiceHeaderInput, lines: InvoiceLineInput[]) {
  const pool = await poolPromise;
  const trx = await pool.transaction();
  await trx.begin();
  try {
    const r = trx.request();
    r.input('QboId', sql.NVarChar, header.QboId);
    r.input('TxnDate', sql.Date, header.TxnDate || null);
    r.input('CustomerId', sql.NVarChar, header.CustomerId || null);
    r.input('TotalAmt', sql.Decimal(18, 4), header.TotalAmt || 0);
    r.input('MetaData_LastUpdatedTime', sql.DateTimeOffset, header.MetaData_LastUpdatedTime || null);
    // Upsert header
    await r.query(`
      IF EXISTS (SELECT 1 FROM dbo.QBO_Invoices WHERE QboId = @QboId)
        UPDATE dbo.QBO_Invoices SET TxnDate = @TxnDate, CustomerId = @CustomerId, TotalAmt = @TotalAmt, MetaData_LastUpdatedTime = @MetaData_LastUpdatedTime, UpdatedAt = SYSUTCDATETIME() WHERE QboId = @QboId
      ELSE
        INSERT INTO dbo.QBO_Invoices (QboId, TxnDate, CustomerId, TotalAmt, MetaData_LastUpdatedTime) VALUES (@QboId, @TxnDate, @CustomerId, @TotalAmt, @MetaData_LastUpdatedTime)
    `);

    // Nuke existing lines
    await trx.request().input('InvoiceQboId', sql.NVarChar, header.QboId).query('DELETE FROM dbo.QBO_InvoiceLines WHERE InvoiceQboId = @InvoiceQboId');

    // Insert lines in batches
    if (lines && lines.length > 0) {
      // Use parameterized insert per line (could be optimized to TVP)
      for (const ln of lines) {
        const ri = trx.request();
        ri.input('LineId', sql.NVarChar, ln.LineId);
        ri.input('InvoiceQboId', sql.NVarChar, ln.InvoiceQboId);
        ri.input('ItemId', sql.NVarChar, ln.ItemId || null);
        ri.input('ItemName', sql.NVarChar, ln.ItemName || null);
        ri.input('Qty', sql.Decimal(18, 4), ln.Qty || 0);
        ri.input('Amount', sql.Decimal(18, 4), ln.Amount || 0);
        await ri.query('INSERT INTO dbo.QBO_InvoiceLines (LineId, InvoiceQboId, ItemId, ItemName, Qty, Amount) VALUES (@LineId, @InvoiceQboId, @ItemId, @ItemName, @Qty, @Amount)');
      }
    }

    await trx.commit();
  } catch (err) {
    await trx.rollback();
    throw err;
  }
}

export async function deleteInvoice(qboId: string) {
  const pool = await poolPromise;
  await pool.request().input('QboId', sql.NVarChar, qboId).query('DELETE FROM dbo.QBO_Invoices WHERE QboId = @QboId');
}
