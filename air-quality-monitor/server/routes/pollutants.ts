import { Router } from 'express';
import { getPool }   from '../db';
const router = Router();

router.get('/', async (_req, res) => {
    const sql = `
        -- dialect: postgresql
        SELECT
            code,
            full_name AS name
        FROM pollutant_types
        ORDER BY code
    `;
    const { rows } = await getPool().query<{code:string;name:string}>(sql);
    res.json(rows);
});

export default router;
