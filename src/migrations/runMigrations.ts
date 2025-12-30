import fs from 'fs';
import path from 'path';
import { poolPromise } from '../utils/pool';

async function run() {
  const pool = await poolPromise;
  const migrationsDir = path.join(__dirname, '../../migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf8');
    console.log('Running', f);
    await pool.request().batch(sql);
  }
  console.log('Migrations complete');
}

run().catch(err => { console.error(err); process.exit(1); });
