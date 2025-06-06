import { Pool } from 'pg';
import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: path.resolve(__dirname, "../.env.local")
});

// Оголошуємо пул з'єднань поза функцією для повторного використання
let poolInstance: Pool | null = null;

export function getPool(): Pool {
    if (!poolInstance) {
        poolInstance = new Pool({
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT || '5432', 10),

        });

        // Обробка помилок підключення
        poolInstance.on('error', (err) => {
            console.error('Unexpected error on idle client', err);
            process.exit(-1);
        });
    }
    return poolInstance;
}

// Додаткова функція для коректного закриття пула при завершенні роботи
export async function closePool(): Promise<void> {
    if (poolInstance) {
        await poolInstance.end();
        poolInstance = null;
    }
}