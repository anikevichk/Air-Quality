const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../thresholds';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/thresholds', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /thresholds/thresholds', () => {
  it('returns single threshold row', async () => {
    const row = { code:'CO', pollutant_id:1, good_limit:1, moderate_limit:2, unhealthy_sensitive_limit:3, unhealthy_limit:4, hazardous_limit:5 };
    mockQuery.mockResolvedValueOnce({ rows: [row] });

    const res = await request(app)
      .get('/thresholds/thresholds')
      .query({ code:'CO' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(row);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['CO']);
  });

  it('returns null if no rows', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .get('/thresholds/thresholds')
      .query({ code:'NO2' });
    expect(res.status).toBe(200);
    expect(res.body).toBeNull();
  });

  it('handles errors', async () => {
    const err = new Error('fail');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app)
      .get('/thresholds/thresholds')
      .query({ code:'X' });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith(err);

    spy.mockRestore();
  });
});

describe('GET /thresholds/all-thresholds', () => {
  it('returns map of code→threshold', async () => {
    const rows = [
      { code:'CO', pollutant_id:1, good_limit:1, moderate_limit:2, unhealthy_sensitive_limit:3, unhealthy_limit:4, hazardous_limit:5 }
    ];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/thresholds/all-thresholds');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ CO: rows[0] });
  });

  it('handles errors', async () => {
    const err = new Error('fail');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/thresholds/all-thresholds');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith(err);

    spy.mockRestore();
  });
});
