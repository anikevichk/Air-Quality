import { Router, type Request, type Response } from 'express';
import { getPool } from '../db';

const router = Router();
const pool = getPool();

interface Sensor {
  sensor_id: number;
  type_id: number;
  location_id: number;
  status: string;
  info: string;
}

interface Pollutant {
  code: string;
  full_name: string;
  description: string;
}

// lista czujników (wszystkie, niezależnie od statusu)
router.get(
  '/sensors',
  async (
    req: Request<{}, {}, {}, { info?: string }>,
    res: Response<Sensor[] | { error: string }>
  ): Promise<void> => {
    const { info } = req.query;
    try {
      let query = 'SELECT * FROM sensors';
      let params: any[] = [];
      if (info) {
        query += ' WHERE LOWER(info) LIKE LOWER($1)';
        params.push(`%${info}%`);
      }
      const { rows } = await pool.query<Sensor>(query, params);
      res.json(rows);
    } catch (error) {
      console.error('Error fetching sensors:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// zmiana statusu czujnika
router.patch(
  '/sensors/:sensor_id',
  async (
    req: Request<{ sensor_id: string }, {}, { status: string }>,
    res: Response<{ message: string } | { error: string }>
  ): Promise<void> => {
    const { sensor_id } = req.params;
    const { status } = req.body;

    if (!['active', 'inactive'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    try {
      await pool.query(
        'UPDATE sensors SET status = $1 WHERE sensor_id = $2',
        [status, sensor_id]
      );
      res.json({ message: 'Sensor status updated successfully' });
    } catch (error) {
      console.error('Error updating sensor status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// dodanie nowego typu zanieczyszczenia
router.post(
  '/pollutants',
  async (
    req: Request<{}, {}, Pollutant>,
    res: Response<{ message: string } | { error: string }>
  ): Promise<void> => {
    const { code, full_name, description } = req.body;

    if (!code || !full_name) {
      res.status(400).json({ error: 'Code and full_name are required' });
      return;
    }

    try {
      await pool.query(
        'INSERT INTO pollutant_types (code, full_name, description) VALUES ($1, $2, $3)',
        [code, full_name, description]
      );
      res.json({ message: 'New pollutant type added successfully' });
    } catch (error) {
      console.error('Error adding pollutant:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// usuń typ zanieczyszczenia
router.delete(
  '/pollutants/:code',
  async (
    req: Request<{ code: string }, {}, {}, {}>,
    res: Response<{ message: string } | { error: string }>
  ): Promise<void> => {
    const { code } = req.params;
    try {
      const { rowCount } = await pool.query(
        'DELETE FROM pollutant_types WHERE code = $1',
        [code]
      );
      if (rowCount === 0) {
        res.status(404).json({ error: 'Nie znaleziono typu zanieczyszczenia' });
      } else {
        res.json({ message: 'Typ zanieczyszczenia został usunięty.' });
      }
    } catch (error) {
      console.error('Błąd podczas usuwania typu:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
