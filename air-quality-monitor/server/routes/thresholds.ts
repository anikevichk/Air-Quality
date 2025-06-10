import { Router} from 'express';
import { getPool } from '../db';


const router = Router();
const pool = getPool();

router.get('/thresholds', async (req, res) => {
    try {
        const { code } = req.query;
        const query = `
        -- dialect: postgresql
      SELECT pt.*, p.code 
      FROM pollutant_thresholds pt
      JOIN pollutant_types p ON pt.pollutant_id = p.type_id
      WHERE p.code = $1
    `;
        const result = await pool.query(query, [code]);
        res.json(result.rows[0] || null);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.get('/all-thresholds', async (_req, res) => {
    try {
        const query = `
     -- dialect: postgresql
      SELECT pt.*, p.code 
      FROM pollutant_thresholds pt
      JOIN pollutant_types p ON pt.pollutant_id = p.type_id
    `;
        const result = await pool.query(query);

        const thresholds = result.rows.reduce((acc, row) => {
            acc[row.code] = row;
            return acc;
        }, {});

        res.json(thresholds);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;