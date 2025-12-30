import axios from 'axios';
import axiosRetry from 'axios-retry';
import { config } from './config';
import pino from 'pino';
import { decrypt, encrypt } from './utils/crypto';
import { getConfig, saveRefreshToken } from './services/systemConfig';

const logger = pino({ level: config.logLevel });
axiosRetry(axios, { retries: 3, retryDelay: axiosRetry.exponentialDelay });

const QBO_TOKEN_URL = (env: 'sandbox'|'production') => env === 'sandbox'
  ? 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer'
  : 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';

// Returns a valid access token, rotating refresh token in DB if necessary
export async function getAccessToken(): Promise<string> {
  const cfg = await getConfig();
  if (!cfg.RefreshToken) throw new Error('RefreshToken not set in SystemConfig');
  const tokenResp = await refreshTokenSwap(cfg.RefreshToken);
  // Encrypt new refresh token and save atomically
  const encrypted = encrypt(tokenResp.refresh_token);
  await saveRefreshToken(encrypted);
  return tokenResp.access_token;
}

async function refreshTokenSwap(refreshToken: string): Promise<{ access_token: string; refresh_token: string; expires_in: number; }>{
  logger.info('Refreshing access token using refresh_token');
  const resp = await axios.post(QBO_TOKEN_URL(config.qbo.env), new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken
  }), {
    auth: {
      username: config.qbo.clientId,
      password: config.qbo.clientSecret
    },
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return resp.data;
}
