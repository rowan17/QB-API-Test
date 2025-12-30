import sql from 'mssql';
import { config } from './config';

const poolPromise = new sql.ConnectionPool({
  user: config.db.user,
  password: config.db.password,
  server: config.db.server,
  database: config.db.database,
  port: config.db.port,
  options: {
    encrypt: false,
    enableArithAbort: true
  }
}).connect();

export async function query<T = any>(queryText: string, params?: Record<string, any>): Promise<T[]> {
  const pool = await poolPromise;
  const request = pool.request();
  if (params) {
    for (const [k, v] of Object.entries(params)) request.input(k, v);
  }
  const res = await request.query(queryText);
  return res.recordset as T[];
}

export async function transaction<T = any>(work: (trx: sql.Transaction) => Promise<T>): Promise<T> {
  const pool = await poolPromise;
  const trx = new sql.Transaction(pool);
  await trx.begin();
  try {
    const result = await work(trx);
    await trx.commit();
    return result;
  } catch (err) {
    await trx.rollback();
    throw err;
  }
}

export { sql };
