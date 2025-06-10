import { Router, type Request, type Response } from 'express';
import { getPool } from '../db';

const router = Router();
const pool = getPool();

interface Alert {
    alert_id: number;
    sensor_id: number;
    pollutant_id: number;
    timestamp: string;
    value: number;
    threshold: number;
    message: string;
    pollutant_name: string;
    pollutant_code: string;
}

interface CityQuery {
    city?: string;
}

router.get(
    '/by-city',
    async (
        req: Request<unknown, unknown, unknown, CityQuery>,
        res: Response<Alert[] | { error: string }>
    ): Promise<void> => {
        const { city } = req.query;

        if (!city) {
            res.status(400).json({ error: 'City parameter is required' });
            return;
        }

        try {
            const query = `
                -- dialect: postgresql
                SELECT 
                    a.*, 
                    pt.full_name AS pollutant_name,
                    pt.code AS pollutant_code
                FROM alerts a
                JOIN pollutant_types pt ON a.pollutant_id = pt.type_id
                JOIN sensors s ON a.sensor_id = s.sensor_id
                JOIN locations l ON s.location_id = l.location_id
                WHERE LOWER(UNACCENT(l.city)) = LOWER(UNACCENT($1))
                ORDER BY a.timestamp DESC
            `;

            const { rows } = await pool.query<Alert>(query, [city]);
            res.json(rows);
        } catch (error) {
            console.error('Error fetching alerts:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    }
);

export default router;