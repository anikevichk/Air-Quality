import { Router, type Request, type Response } from 'express';
import { Pool } from 'pg';

const router = Router();

const pool = new Pool({
    user: 'mivashch',
    host: 'localhost',
    database: 'air_quality',
    password: 'Athlone360',
    port: 5432,
});

interface Sensor {
    sensor_id: number;
    info: string | null;
    status: string;
    pollutant_type: string;
    city: string;
    street: string;
    coordinates: string;
}

interface CityQuery {
    city?: string;
}

router.get(
    '/by-city',
    async (
        req: Request<{}, {}, {}, CityQuery>,
        res: Response<Sensor[]>
    ): Promise<void> => {
        const { city } = req.query;

        if (!city) {
            res.status(400).json({ error: 'City parameter is required' } as any);
            return;
        }

        try {
            const query = `
                SELECT
                    s.sensor_id,
                    s.info,
                    s.status,
                    pt.full_name AS pollutant_type,
                    l.city,
                    l.street,
                    ST_AsText(l.geom) AS coordinates
                FROM sensors s
                         JOIN locations l ON s.location_id = l.location_id
                         JOIN pollutant_types pt ON s.type_id = pt.type_id
                WHERE LOWER(l.city) LIKE LOWER($1)
                ORDER BY l.city, l.street;
            `;

            const { rows } = await pool.query<Sensor>(query, [`%${city}%`]);
            res.json(rows);
        } catch (error) {
            console.error('Error fetching sensors:', error);
            res.status(500).json({ error: 'Internal server error' } as any);
        }
    }
);


router.get(
    '/cities',
    async (_req: Request, res: Response<string[]>): Promise<void> => {
        try {
            const { rows } = await pool.query<{ city: string }>(`
                SELECT DISTINCT city
                FROM locations
                ORDER BY city
            `);
            const cities = rows.map((row) => row.city);
            res.json(cities);
        } catch (error) {
            console.error('Error fetching cities:', error);
            res.status(500).json({ error: 'Internal server error' } as any);
        }
    }
);

export default router;
