import nock from 'nock';
import { runDelta } from '../src/deltaSync';
import { config } from '../src/config';

jest.mock('../src/services/invoiceService', () => ({
  upsertInvoice: jest.fn().mockResolvedValue(undefined),
  deleteInvoice: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../src/services/systemConfig', () => ({
  getConfig: jest.fn().mockResolvedValue({ Id: 1, LastSyncTimestamp: null, RefreshToken: null }),
  updateLastSync: jest.fn().mockResolvedValue(undefined)
}));

jest.mock('../src/auth', () => ({
  getAccessToken: jest.fn().mockResolvedValue('fake-access-token')
}));

const sample = require('../src/sampleData/sampleInvoice.json');

describe('deltaSync', () => {
  afterEach(() => nock.cleanAll());

  test('processes CDC create/update', async () => {
    // CDC returns a CdcResponse structure with an Invoice entry
    nock('https://sandbox-quickbooks.api.intuit.com')
      .get(`/v3/company/${encodeURIComponent(config.qbo.realmId)}/cdc`)
      .query(true)
      .reply(200, { CdcResponse: { QueryResponse: { Invoice: [{ Id: sample.Id }] } } });

    // GET invoice by ID
    nock('https://sandbox-quickbooks.api.intuit.com')
      .get(`/v3/company/${encodeURIComponent(config.qbo.realmId)}/invoice/${encodeURIComponent(sample.Id)}`)
      .reply(200, { Invoice: sample });

    await runDelta();
    const { upsertInvoice } = require('../src/services/invoiceService');
    expect(upsertInvoice).toHaveBeenCalled();
  });
});
