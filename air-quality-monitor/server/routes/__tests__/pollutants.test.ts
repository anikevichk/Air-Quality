const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../pollutants';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/pollutants', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /pollutants', () => {
  it('returns list of codes and names', async () => {
    const rows = [{ code:'CO', name:'Carbon Monoxide' }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/pollutants');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
  });
});
