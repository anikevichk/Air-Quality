const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../aggregates';

let app: Express;
beforeAll(() => {
  app = express();
  app.use(express.json());
  app.use('/aggregates', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /aggregates/:sensor_id', () => {
  it('returns date list when no date query', async () => {
    const dates = [{ date: '2025-06-10' }];
    mockQuery.mockResolvedValueOnce({ rows: dates });

    const res = await request(app).get('/aggregates/5');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(dates);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('SELECT DISTINCT date'),
      ['5']
    );
  });

  it('returns aggregates when date provided', async () => {
    const aggs = [{
      aggregate_id: 1,
      sensor_id: 5,
      pollutant_id: 2,
      date: '2025-06-10',
      avg_value: 10,
      max_value: 15,
      min_value: 5
    }];
    mockQuery.mockResolvedValueOnce({ rows: aggs });

    const res = await request(app)
      .get('/aggregates/5')
      .query({ date: '2025-06-10' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(aggs);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('FROM daily_aggregates'),
      ['5','2025-06-10']
    );
  });

  it('returns 500 on db error', async () => {
    const err = new Error('boom');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/aggregates/5');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith('Error fetching daily aggregates:', err);

    spy.mockRestore();
  });
});
