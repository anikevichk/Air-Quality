const mockQuery = jest.fn();
jest.mock('../../db', () => ({
  getPool: () => ({ query: mockQuery }),
}));

import express, { Express } from 'express';
import request from 'supertest';
import router from '../admin';

let app: Express;
beforeAll(() => {
  app = express();
  app.use(express.json());
  app.use('/', router);
});

afterEach(() => {
  mockQuery.mockReset();
  jest.clearAllMocks();
});

describe('GET /sensors', () => {
  it('returns all sensors without filter', async () => {
    const rows: any[] = [
      { sensor_id: 1, type_id: 2, location_id: 3, status: 'active', info: 'abc' },
    ];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/sensors');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockQuery).toHaveBeenCalledWith('SELECT * FROM sensors', []);
  });

  it('filters sensors by info', async () => {
    const rows: any[] = [];
    mockQuery.mockResolvedValueOnce({ rows });

    const res = await request(app)
      .get('/sensors')
      .query({ info: 'foo' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(mockQuery).toHaveBeenCalledWith(
      'SELECT * FROM sensors WHERE LOWER(info) LIKE LOWER($1)',
      ['%foo%']
    );
  });

  it('handles database errors', async () => {
    const error = new Error('fail');
    mockQuery.mockRejectedValueOnce(error);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).get('/sensors');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(consoleSpy).toHaveBeenCalledWith('Error fetching sensors:', error);

    consoleSpy.mockRestore();
  });
});

describe('PATCH /sensors/:sensor_id', () => {
  it('updates status when valid', async () => {
    mockQuery.mockResolvedValueOnce({});
    const res = await request(app)
      .patch('/sensors/5')
      .send({ status: 'active' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Sensor status updated successfully' });
    expect(mockQuery).toHaveBeenCalledWith(
      'UPDATE sensors SET status = $1 WHERE sensor_id = $2',
      ['active', '5']
    );
  });

  it('returns 400 on invalid status', async () => {
    const res = await request(app)
      .patch('/sensors/5')
      .send({ status: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid status' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('handles database errors', async () => {
    const error = new Error('fail');
    mockQuery.mockRejectedValueOnce(error);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app)
      .patch('/sensors/5')
      .send({ status: 'inactive' });
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(consoleSpy).toHaveBeenCalledWith('Error updating sensor status:', error);

    consoleSpy.mockRestore();
  });
});

describe('POST /pollutants', () => {
  it('adds pollutant when payload is valid', async () => {
    mockQuery.mockResolvedValueOnce({});
    const payload = { code: 'X', full_name: 'X Full', description: 'desc' };

    const res = await request(app)
      .post('/pollutants')
      .send(payload);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'New pollutant type added successfully' });
    expect(mockQuery).toHaveBeenCalledWith(
      'INSERT INTO pollutant_types (code, full_name, description) VALUES ($1, $2, $3)',
      ['X', 'X Full', 'desc']
    );
  });

  it('rejects when code or full_name missing', async () => {
    let res = await request(app)
      .post('/pollutants')
      .send({ full_name: 'Only name', description: '' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Code and full_name are required' });

    res = await request(app)
      .post('/pollutants')
      .send({ code: 'Y', description: '' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Code and full_name are required' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('handles database errors', async () => {
    const error = new Error('fail');
    mockQuery.mockRejectedValueOnce(error);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    const payload = { code: 'Z', full_name: 'Z Full', description: '' };
    const res = await request(app)
      .post('/pollutants')
      .send(payload);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(consoleSpy).toHaveBeenCalledWith('Error adding pollutant:', error);

    consoleSpy.mockRestore();
  });
});

describe('DELETE /pollutants/:code', () => {
  it('deletes when exists', async () => {
    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    const res = await request(app).delete('/pollutants/ABC');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Typ zanieczyszczenia został usunięty.' });
    expect(mockQuery).toHaveBeenCalledWith(
      'DELETE FROM pollutant_types WHERE code = $1',
      ['ABC']
    );
  });

  it('returns 404 when not found', async () => {
    mockQuery.mockResolvedValueOnce({ rowCount: 0 });
    const res = await request(app).delete('/pollutants/DEF');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Nie znaleziono typu zanieczyszczenia' });
  });

  it('handles database errors', async () => {
    const error = new Error('fail');
    mockQuery.mockRejectedValueOnce(error);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    const res = await request(app).delete('/pollutants/GHI');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Error'), error);

    consoleSpy.mockRestore();
  });
});
