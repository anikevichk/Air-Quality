const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../sensors';

let app: Express;
beforeAll(() => {
  app = express();
  app.use(express.json());
  app.use('/sensors', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /sensors/by-city', () => {
  it('returns 400 if no city', async () => {
    const res = await request(app).get('/sensors/by-city');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'City parameter is required' });
  });

  it('returns sensor data', async () => {
    const rows = [{ info:null, status:'active', pollutant_type:'X', city:'C', street:'S', coordinates:'POINT(0 0)', no2:1,o3:2,pm10:3,pm25:4,c6h6:5,co:6,so2:7, latest_timestamp:null }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app)
      .get('/sensors/by-city')
      .query({ city: 'C' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
  });

  it('handles db error', async () => {
    const err = new Error('fail');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/sensors/by-city').query({ city:'C' });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith('Error fetching sensors:', err);

    spy.mockRestore();
  });
});

describe('GET /sensors/cities', () => {
  it('returns city list', async () => {
    const rows = [{ city:'A' },{ city:'B' }];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/sensors/cities');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(['A','B']);
  });

  it('handles error', async () => {
    const err = new Error('oops');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/sensors/cities');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith('Error fetching cities:', err);

    spy.mockRestore();
  });
});

describe('PATCH /sensors/:sensor_id', () => {
  it('returns 400 if missing', async () => {
    const res = await request(app).patch('/sensors/').send({ status:'x' });
    expect(res.status).toBe(404);
  });

  it('updates when valid', async () => {
    mockQuery.mockResolvedValueOnce({});
    const res = await request(app).patch('/sensors/5').send({ status:'active' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Status updated successfully' });
  });

  it('handles error', async () => {
    const err = new Error('fail');
    mockQuery.mockRejectedValueOnce(err);
    const spy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).patch('/sensors/5').send({ status:'inactive' });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalledWith('Error updating sensor status:', err);

    spy.mockRestore();
  });
});
