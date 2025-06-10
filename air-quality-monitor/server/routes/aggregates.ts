import { Router, type Request, type Response } from 'express';
import { getPool } from '../db';

const router = Router();
const pool = getPool();

interface DailyAggregate {
    aggregate_id: number;
    sensor_id: number;
    pollutant_id: number;
    date: string;
    avg_value: number | null;
    max_value: number | null;
    min_value: number | null;
}

interface SensorIdParam {
    sensor_id: string;
}

interface DateQuery {
    date?: string;
}

router.get(
    '/:sensor_id',
    async (
        req: Request<SensorIdParam, unknown, unknown, DateQuery>,
        res: Response<DailyAggregate[] | { date: string }[] | { error: string }>
    ): Promise<void> => {
        const { sensor_id } = req.params;
        const { date } = req.query;

        if (!sensor_id) {
            res.status(400).json({ error: 'sensor_id is required' });
            return;
        }

        try {
            if (date) {
                const query = `
                    -- dialect: postgresql
                    SELECT 
                        aggregate_id, 
                        sensor_id, 
                        pollutant_id, 
                        date, 
                        avg_value, 
                        max_value, 
                        min_value
                    FROM daily_aggregates
                    WHERE sensor_id = $1 AND date = $2
                    ORDER BY date
                `;
                const { rows } = await pool.query<DailyAggregate>(query, [
                    sensor_id,
                    date
                ]);
                res.json(rows);
            } else {
                const query = `
                    -- dialect: postgresql
                    SELECT DISTINCT date
                    FROM daily_aggregates
                    WHERE sensor_id = $1
                    ORDER BY date
                `;
                const { rows } = await pool.query<{ date: string }>(query, [
                    sensor_id
                ]);
                res.json(rows);
            }
        } catch (error) {
            console.error('Error fetching daily aggregates:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    }
);

export default router;
