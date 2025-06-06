import { Router } from "express"
import { Pool } from "pg"
import dotenv from "dotenv"
import path from "path"

const router = Router()

dotenv.config({
    path: path.resolve(__dirname, "../../.env.local")
})

const pool = new Pool({
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT as string, 10)
})

router.get("/", async (_, res) => {
    const client = await pool.connect()
    try {
        const result = await client.query(`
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
        console.error("Ошибка при получении координат:", err)
        res.status(500).json({ error: "Ошибка при загрузке данных" })
    } finally {
        client.release()
    }
})

export default router
