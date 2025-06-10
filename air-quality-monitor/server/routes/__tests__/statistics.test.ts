const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../statistics';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/statistics', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /statistics', () => {
  it('uses default pollutant and returns top cities', async () => {
    const rows = [{ city:'X', average:1.23 }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/statistics');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['PM10']);
  });

  it('accepts pollutant query', async () => {
    const rows = [{ city:'Y', average:4.56 }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app)
      .get('/statistics')
      .query({ pollutant: 'o3' });
    expect(res.status).toBe(200);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['O3']);
  });
});

describe('GET /statistics/exceedance-heatmap', () => {
  it('defaults days to 7', async () => {
    const rows = [{ lat:1, lon:2, days_exceeded:1, total_days:7, pct_exceeded:14.29 }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/statistics/exceedance-heatmap')
      .query({ pollutant:'no2' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['NO2',7]);
  });

  it('accepts days override', async () => {
    const rows = [{ lat:3, lon:4, days_exceeded:2, total_days:3, pct_exceeded:66.67 }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app)
      .get('/statistics/exceedance-heatmap')
      .query({ pollutant:'pm2.5', days:'3' });
    expect(res.status).toBe(200);
    expect(mockQuery).toHaveBeenCalledWith(expect.any(String), ['PM2.5',3]);
  });
});
