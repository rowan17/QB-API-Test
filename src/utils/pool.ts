import sql from 'mssql';
import { config } from '../config';

// DEBUG: See exactly what the script is trying to use
console.log('--- DEBUG CREDENTIALS ---');
console.log('User:', config.db.user);
console.log('Password:', config.db.password);
console.log('Server:', config.db.server);
console.log('-------------------------');

export const poolPromise = new sql.ConnectionPool({
  user: config.db.user,
  password: config.db.password,
  server: config.db.server,
  database: config.db.database,
  port: config.db.port,
  options: { encrypt: true, trustServerCertificate: true, enableArithAbort: true }
}).connect();

export { sql };