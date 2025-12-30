import { encrypt, decrypt } from '../src/utils/crypto';

test('encrypt/decrypt roundtrip', () => {
  const secret = 'my-refresh-token-123';
  const enc = encrypt(secret);
  expect(enc).toBeTruthy();
  const dec = decrypt(enc);
  expect(dec).toBe(secret);
});
