import { Router, type Request, type Response } from 'express';
import { getPool } from '../db';

const router = Router();
const pool = getPool();

interface Sensor {
    info: string | null;
    status: string;
    pollutant_type: string;
    city: string;
    street: string;
    coordinates: string;

    no2: number;
    o3: number;
    pm10: number;
    pm25: number;
    c6h6: number;
    co: number;
    so2: number;

    latest_timestamp: string | null;
}

interface CityQuery {
    city?: string;
}

router.get(
    '/by-city',
    async (
        req: Request<unknown, unknown, unknown, CityQuery>,
        res: Response<Sensor[]>
    ): Promise<void> => {
        const { city } = req.query;

        if (!city) {
            res.status(400).json({ error: 'City parameter is required' } as any);
            return;
        }

        try {
            const query = `
                -- dialect: postgresql
                WITH latest_measurements AS (
                    SELECT
                        l.city,
                        pt.code AS pollutant_code,
                        m.value,
                        m.timestamp,
                        ROW_NUMBER() OVER (PARTITION BY l.city, pt.code ORDER BY m.timestamp DESC) AS rn
                    FROM measurements m
                             JOIN sensors s ON m.sensor_id = s.sensor_id
                             JOIN locations l ON s.location_id = l.location_id
                             JOIN pollutant_types pt ON m.pollutant_id = pt.type_id
                    WHERE LOWER(l.city) LIKE LOWER($1)
                      AND pt.code IN ('NO2', 'O3', 'PM10', 'PM2.5', 'C6H6', 'CO', 'SO2')
                ),
                     city_sensors AS (
                         SELECT DISTINCT ON (s.sensor_id)
                    s.sensor_id,
                    s.info,
                    s.status,
                    l.city,
                    l.street,
                    ST_AsText(l.geom) AS coordinates
                FROM sensors s
                    JOIN locations l ON s.location_id = l.location_id
                WHERE LOWER(l.city) = LOWER($1)
                ORDER BY s.sensor_id
                    )

                SELECT
                    cs.info,
                    cs.status,
                    'Multiple' AS pollutant_type, -- Оскільки ми агрегуємо різні типи
                    cs.city,
                    cs.street,
                    cs.coordinates,

                    MAX(CASE WHEN lm.pollutant_code = 'NO2' THEN lm.value END)::float AS NO2,
                    MAX(CASE WHEN lm.pollutant_code = 'O3' THEN lm.value END)::float AS O3,
                    MAX(CASE WHEN lm.pollutant_code = 'PM10' THEN lm.value END)::float AS PM10,
                    MAX(CASE WHEN lm.pollutant_code = 'PM2.5' THEN lm.value END)::float AS PM25,
                    MAX(CASE WHEN lm.pollutant_code = 'C6H6' THEN lm.value END)::float AS C6H6,
                    MAX(CASE WHEN lm.pollutant_code = 'CO' THEN lm.value END)::float AS CO,
                    MAX(CASE WHEN lm.pollutant_code = 'SO2' THEN lm.value END)::float AS SO2,

                    MAX(lm.timestamp) AS latest_timestamp
                FROM city_sensors cs
                         LEFT JOIN latest_measurements lm ON lm.city = cs.city AND lm.rn = 1
                GROUP BY cs.info, cs.status, cs.city, cs.street, cs.coordinates
                ORDER BY cs.city, cs.street;
            `;
            const { rows } = await pool.query<Sensor>(query, [`${city}`]);
            console.log(rows);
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
                -- dialect: postgresql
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

    router.patch(
      '/:sensor_id',
      async (
        req: Request<{ sensor_id: string }, unknown, { status: string }>,
        res: Response
      ): Promise<void> => {
        const { sensor_id } = req.params;
        const { status } = req.body;

        if (!sensor_id || !status) {
          res.status(400).json({ error: 'Missing sensor_id or status' });
          return;
        }

        try {
          const query = `
              -- dialect: postgresql
              UPDATE sensors
              SET status = $1
              WHERE sensor_id = $2
          `;
          await pool.query(query, [status, sensor_id]);
          res.status(200).json({ message: 'Status updated successfully' });
        } catch (error) {
          console.error('Error updating sensor status:', error);
          res.status(500).json({ error: 'Internal server error' });
        }
      }
    );


export default router;
