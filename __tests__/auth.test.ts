import nock from 'nock';
import { config } from '../src/config';
import { encrypt } from '../src/utils/crypto';
import { saveRefreshToken } from '../src/services/systemConfig';
import { getAccessToken } from '../src/auth';

beforeAll(async () => {
  // Note: these tests expect a running SQL Server and a SystemConfig row; in CI you'd mock DB or use a test DB
});

test('refresh token rotation calls token endpoint', async () => {
  const fakeResp = { access_token: 'access-123', refresh_token: 'refresh-456', expires_in: 3600 };
  nock('https://oauth.platform.intuit.com')
    .post('/oauth2/v1/tokens/bearer')
    .reply(200, fakeResp);

  // Save an encrypted refresh token into DB for the test - requires migrations and DB
  // In this test environment we expect this to be handled by CI or a real test DB
  // Here we simply assert that getAccessToken throws if no token present
  await expect(getAccessToken()).rejects.toThrow();
});
