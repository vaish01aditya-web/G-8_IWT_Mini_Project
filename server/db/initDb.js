import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { pool, ensureDatabaseExists } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_STAFF = [
  {
    username: 'cook',
    password: 'cook123',
    fullName: 'Monica Geller (Head Chef)',
    role: 'cook',
  },
  {
    username: 'reception',
    password: 'reception123',
    fullName: 'Gunther Central Perk (Front Desk)',
    role: 'receptionist',
  },
  {
    username: 'admin',
    password: 'admin123',
    fullName: 'Rachel Green (Café Manager)',
    role: 'admin',
  },
];

export async function initDb() {
  await ensureDatabaseExists();

  const schemaSql = fs.readFileSync(
    path.join(__dirname, 'schema.sql'),
    'utf8'
  );
  await pool.query(schemaSql);

  // Seed default demo staff accounts idempotently
  for (const staff of DEFAULT_STAFF) {
    const passwordHash = await bcrypt.hash(staff.password, 10);
    await pool.query(
      `INSERT INTO staff_users (username, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      [staff.username, passwordHash, staff.fullName, staff.role]
    );
  }

  console.log('[DB] PostgreSQL schema initialized and default staff accounts verified.');
}
