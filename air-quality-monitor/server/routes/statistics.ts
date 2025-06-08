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

export default router;
