import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required.');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function ensureDatabaseExists() {
  const url = new URL(process.env.DATABASE_URL);
  const targetDb = url.pathname.replace(/^\//, '');
  if (!targetDb) return;

  try {
    await pool.query('SELECT 1');
  } catch (err) {
    // 3D000 = invalid_catalog_name (database does not exist yet)
    if (err.code === '3D000') {
      const adminUrl = new URL(process.env.DATABASE_URL);
      adminUrl.pathname = '/postgres';
      const adminPool = new Pool({ connectionString: adminUrl.toString() });
      try {
        const safeDbName = targetDb.replace(/[^a-zA-Z0-9_]/g, '');
        const check = await adminPool.query(
          'SELECT 1 FROM pg_database WHERE datname = $1',
          [safeDbName]
        );
        if (check.rowCount === 0) {
          await adminPool.query(`CREATE DATABASE "${safeDbName}"`);
          console.log(`[DB] Created database "${safeDbName}".`);
        }
      } finally {
        await adminPool.end();
      }
    } else {
      throw err;
    }
  }
}
