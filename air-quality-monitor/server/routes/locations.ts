import { Router } from "express"
import { getPool } from '../db';

const router = Router()
const pool = getPool();

router.get("/", async (_, res) => {
    const client = await pool.connect()
    try {
        const result = await client.query(`
            -- dialect: postgresql
            SELECT
                s.sensor_id,
                l.city,
                l.street,
                ST_Y(l.geom::geometry) AS lat,
                ST_X(l.geom::geometry) AS lng,
                m.value,
                pt.good_limit,
                pt.moderate_limit,
                pt.unhealthy_sensitive_limit,
                pt.unhealthy_limit,
                pt.hazardous_limit,
                ppt.code AS pollutant_code
            FROM sensors s
            JOIN locations l ON s.location_id = l.location_id
            LEFT JOIN LATERAL (
                SELECT m.value, m.pollutant_id
                FROM measurements m
                WHERE m.sensor_id = s.sensor_id
                ORDER BY m.timestamp DESC
                LIMIT 1
            ) m ON true
            LEFT JOIN pollutant_thresholds pt ON pt.pollutant_id = m.pollutant_id
            LEFT JOIN pollutant_types ppt ON ppt.type_id = m.pollutant_id
            WHERE s.status = 'active'
        `)

        res.json(result.rows)
    } catch (err) {
        console.error("Błąd podczas pobierania współrzędnych:", err);
        res.status(500).json({ error: "Błąd podczas ładowania danych" });
    } finally {
        client.release()
    }
})

export default router
