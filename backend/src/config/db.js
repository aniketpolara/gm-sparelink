import fs from 'node:fs';
import mysql from 'mysql2';
import { env } from './env.js';

let pool = null;

/** Creates the connection pool and applies schema.sql (idempotent). */
export const connectDB = async (database = env.db.name) => {
  await closeDB();
  const raw = mysql.createPool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database,
    connectionLimit: env.db.connectionLimit,
    charset: 'utf8mb4',
    timezone: 'Z', // all DATETIMEs are UTC
    decimalNumbers: true, // DECIMAL -> JS number
    stringifyObjects: true, // never expand objects into `key = val` SQL fragments
  });
  raw.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"));
  pool = raw.promise();

  const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
  for (const stmt of schema.split(/;\s*$/m).map((s) => s.trim()).filter(Boolean)) await pool.query(stmt);
  console.log(`MySQL connected: ${database}`);
};

export const closeDB = async () => {
  await pool?.end();
  pool = null;
};

/** Run a query; returns rows (SELECT) or the result header (INSERT/UPDATE/DELETE). */
export const q = async (sql, params = []) => (await pool.query(sql, params))[0];
export const one = async (sql, params) => (await q(sql, params))[0] || null;
