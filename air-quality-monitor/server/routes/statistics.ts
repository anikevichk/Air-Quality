// routes/topCities.ts  (название файла произвольное)
import { Router } from 'express';
import { getPool }    from '../db';
const router = Router();

// здесь — '/', а не '/top-cities'
router.get('/', async (req, res) => {
    const pollutant = (req.query.pollutant as string || 'PM10').toUpperCase();
    const sql = `
    SELECT l.city,
           ROUND(AVG(da.avg_value)::numeric, 2) AS average
      FROM daily_aggregates da
      JOIN sensors s          ON s.sensor_id = da.sensor_id
      JOIN locations l        ON l.location_id = s.location_id
      JOIN pollutant_types pt ON pt.type_id = da.pollutant_id
     WHERE pt.code = $1
       AND da.date = (SELECT MAX(date) FROM daily_aggregates)
     GROUP BY l.city
     ORDER BY average DESC
     LIMIT 5
  `;
    const { rows } = await getPool().query<{city:string;average:number}>(sql, [pollutant]);
    res.json(rows);
});

router.get('/exceedance-heatmap', async (req, res) => {
    const pollutantCode = (req.query.pollutant as string).toUpperCase();
    const days = Number(req.query.days) || 7;

    const sql = `
        SELECT
            ST_Y(loc.geom::geometry)                          AS lat,
            ST_X(loc.geom::geometry)                          AS lon,
            COUNT(*) FILTER (WHERE da.avg_value > th.moderate_limit) AS days_exceeded,
            COUNT(*)                                            AS total_days,
            ROUND(
                    100.0 * COUNT(*) FILTER (WHERE da.avg_value > th.moderate_limit)
        / COUNT(*)
                , 2)                                                 AS pct_exceeded
        FROM daily_aggregates da
                 JOIN sensors s       ON s.sensor_id     = da.sensor_id
                 JOIN locations loc   ON loc.location_id = s.location_id
                 JOIN pollutant_types pt
                      ON pt.type_id                      = da.pollutant_id
                 JOIN pollutant_thresholds th
                      ON th.pollutant_id                 = pt.type_id
        WHERE pt.code = $1
          AND da.date >= NOW() - $2 * INTERVAL '1 day'
        GROUP BY loc.location_id, loc.geom;
    `;

    const { rows } = await getPool().query<{
        lat: number;
        lon: number;
        days_exceeded: number;
        total_days: number;
        pct_exceeded: number;
    }>(sql, [pollutantCode, days]);

    res.json(rows);
});

export default router;
