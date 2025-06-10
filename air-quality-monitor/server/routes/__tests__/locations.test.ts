const client = { query: jest.fn(), release: jest.fn() };
const mockConnect = jest.fn().mockResolvedValue(client);
jest.mock('pg', () => ({
  Pool: jest.fn(() => ({ connect: mockConnect })),
}));
jest.mock('dotenv', () => ({ config: jest.fn() }));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../locations';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/locations', router);
});

afterEach(() => {
  client.query.mockReset();
  client.release.mockReset();
  mockConnect.mockReset();
  jest.clearAllMocks();
});

describe('GET /locations', () => {
  it('returns rows from DB', async () => {
    const rows = [{ sensor_id:1, city:'c', street:'s', lat:10, lng:20, value:5, good_limit:1, moderate_limit:2, unhealthy_sensitive_limit:3, unhealthy_limit:4, hazardous_limit:5, pollutant_code:'X' }];
    client.query.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/locations');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockConnect).toHaveBeenCalled();
    expect(client.release).toHaveBeenCalled();
  });

  it('handles errors', async () => {
    const err = new TypeError('Cannot read properties of undefined (reading \'query\')');
    client.query.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/locations');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Error loading data' });
    expect(spy).toHaveBeenCalledWith('Error getting coordinates:', err);

    spy.mockRestore();
  });
});
