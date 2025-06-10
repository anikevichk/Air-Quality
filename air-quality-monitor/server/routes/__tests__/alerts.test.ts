const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../alerts';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/alerts', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /alerts/by-city', () => {
  it('returns 400 if missing city', async () => {
    const res = await request(app).get('/alerts/by-city');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'City parameter is required' });
  });

  it('returns alerts list', async () => {
    const rows = [{ alert_id:1, sensor_id:2, pollutant_id:3, timestamp:'t', value:1, threshold:2, message:'m', pollutant_name:'n', pollutant_code:'c' }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app)
      .get('/alerts/by-city')
      .query({ city: 'Warsaw' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['Warsaw']);
  });

  it('handles db errors', async () => {
    const err = new Error('fail');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/alerts/by-city').query({ city:'x' });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith('Error fetching alerts:', err);

    spy.mockRestore();
  });
});
