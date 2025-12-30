import dotenv from 'dotenv';
dotenv.config();

export const config = {
  qbo: {
    clientId: process.env.QBO_CLIENT_ID || '',
    clientSecret: process.env.QBO_CLIENT_SECRET || '',
    redirectUri: process.env.QBO_REDRIRECT_URI || 'http://localhost:8000/callback',
    realmId: process.env.QBO_REALM_ID || '',
    env: (process.env.QBO_ENV || 'sandbox') as 'sandbox' | 'production',
  },
  db: {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_DATABASE || 'QBO_SourceOfTruth',
    port: Number(process.env.DB_PORT || '1433')
  },
  sync: {
    pageSize: Number(process.env.SYNC_PAGE_SIZE || '1000'),
    initialHistoryYears: Number(process.env.INITIAL_HISTORY_YEARS || '5')
  },
  encryptionKey: process.env.ENCRYPTION_KEY || 'changeme',
  logLevel: process.env.LOG_LEVEL || 'info'
};
