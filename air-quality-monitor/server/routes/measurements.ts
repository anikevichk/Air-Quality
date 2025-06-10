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
                m.timestamp,
                pt.code AS pollutant_code,
                m.value,
                m.unit
            FROM measurements m
            JOIN sensors s ON m.sensor_id = s.sensor_id
            JOIN locations l ON s.location_id = l.location_id
            JOIN pollutant_types pt ON m.pollutant_id = pt.type_id
            WHERE s.status = 'active'
              AND m.timestamp = (
                  SELECT MAX(m2.timestamp)
                  FROM measurements m2
                  WHERE m2.sensor_id = m.sensor_id
                    AND m2.pollutant_id = m.pollutant_id
              )
            ORDER BY m.timestamp DESC
        `)
        res.json(result.rows)
    } catch (err) {
        console.error("Błąd podczas pobierania ostatnich pomiarów:", err)
        res.status(500).json({ error: "Błąd serwera" })
    } finally {
        client.release()
    }
})

router.get("/:sensorId", async (req, res) => {
    const { sensorId } = req.params
    const client = await pool.connect()
    try {
        const result = await client.query(
            `
            -- dialect: postgresql
            SELECT value, unit, timestamp
            FROM measurements
            WHERE sensor_id = $1
            ORDER BY timestamp DESC
            `,
            [sensorId]
        )
        res.json(result.rows)
    } catch (err) {
        console.error("Błąd podczas pobierania ostatnich pomiarów:", err)
        res.status(500).json({ error: "Błąd serwera" })
    } finally {
        client.release()
    }
})

export default router
