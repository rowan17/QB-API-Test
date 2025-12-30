import nock from 'nock';
import { runHistory } from '../src/historyLoad';
import { config } from '../src/config';

jest.mock('../src/services/invoiceService', () => ({
  upsertInvoice: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../src/auth', () => ({
  getAccessToken: jest.fn().mockResolvedValue('fake-access-token')
}));

const sample = require('../src/sampleData/sampleInvoice.json');

describe('historyLoad', () => {
  afterEach(() => nock.cleanAll());

  test('fetches and upserts invoices', async () => {
    const q = `SELECT * FROM Invoice STARTPOSITION 1 MAXRESULTS 1000`;
    nock('https://sandbox-quickbooks.api.intuit.com')
      .get(`/v3/company/${encodeURIComponent(config.qbo.realmId)}/query`)
      .query(true)
      .reply(200, { QueryResponse: { Invoice: [sample] } });

    await runHistory(1);
    const { upsertInvoice } = require('../src/services/invoiceService');
    expect(upsertInvoice).toHaveBeenCalled();
  });
});
