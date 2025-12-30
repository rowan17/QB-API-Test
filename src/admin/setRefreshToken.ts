import { encrypt } from '../utils/crypto';
import { saveRefreshToken } from '../services/systemConfig';

async function run() {
  const token = process.argv[2];
  if (!token) {
    console.error('Usage: ts-node src/admin/setRefreshToken.ts <refreshToken>');
    process.exit(1);
  }
  const enc = encrypt(token);
  await saveRefreshToken(enc);
  console.log('Saved encrypted refresh token to SystemConfig');
}

run().catch(err => { console.error(err); process.exit(1); });
