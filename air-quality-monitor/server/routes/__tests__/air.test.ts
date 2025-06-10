import express, { Express } from 'express';
import request from 'supertest';
import router from '../air';

let app: Express;
beforeAll(() => {
  app = express();
  app.use('/air', router);
});

describe('GET /air', () => {
  it('returns static AQI payload', async () => {
    const res = await request(app).get('/air');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      aqi: 42,
      city: 'Warsaw',
      description: 'Dobra jakość',
    });
  });
});
