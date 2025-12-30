import { sql, poolPromise } from '../utils/pool';
import { decrypt, encrypt } from '../utils/crypto';

export interface SystemConfigRow {
  Id: number;
  LastSyncTimestamp: Date | null;
  RefreshToken?: string | null;
  LastRefresh?: Date | null;
  LastSuccessfulSync?: Date | null;
}

export async function getConfig(): Promise<SystemConfigRow> {
  const pool = await poolPromise;
  const res = await pool.request().query('SELECT TOP 1 Id, LastSyncTimestamp, RefreshToken, LastRefresh, LastSuccessfulSync FROM dbo.SystemConfig');
  const r = res.recordset[0];
  if (!r) throw new Error('SystemConfig row not found. Run migrations.');
  return {
    Id: r.Id,
    LastSyncTimestamp: r.LastSyncTimestamp,
    RefreshToken: r.RefreshToken ? decrypt(r.RefreshToken) : null,
    LastRefresh: r.LastRefresh,
    LastSuccessfulSync: r.LastSuccessfulSync
  };
}

export async function saveRefreshToken(encryptedToken: string): Promise<void> {
  const pool = await poolPromise;
  await pool.request().input('rt', sql.NVarChar, encryptedToken).query('UPDATE dbo.SystemConfig SET RefreshToken = @rt, LastRefresh = SYSUTCDATETIME()');
}

export async function updateLastSync(now: Date): Promise<void> {
  const pool = await poolPromise;
  await pool.request().input('now', sql.DateTimeOffset, now).query('UPDATE dbo.SystemConfig SET LastSyncTimestamp = @now, LastSuccessfulSync = @now');
}
