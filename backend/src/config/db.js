import fs from 'node:fs';
import mysql from 'mysql2';
import { env, configErrors } from './env.js';
import { ApiError } from '../utils/ApiError.js';

let pool = null;
export const dbStatus = { ready: false, error: null };

const HINTS = {
  ER_ACCESS_DENIED_ERROR: 'Wrong DB_USER or DB_PASSWORD',
  ER_DBACCESS_DENIED_ERROR: 'DB_USER has no access to DB_NAME',
  ER_BAD_DB_ERROR: 'DB_NAME does not exist',
  ECONNREFUSED: 'Cannot reach MySQL at DB_HOST:DB_PORT',
  ENOTFOUND: 'DB_HOST not found',
  ETIMEDOUT: 'Connection to DB_HOST timed out',
};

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
  dbStatus.ready = true;
  dbStatus.error = null;
  console.log(`MySQL connected: ${database}`);
};

/** Keeps retrying until connected, so a DB hiccup (or bad config) never stops the web server. */
export const connectWithRetry = async (delayMs = 10_000) => {
  if (configErrors.length) {
    dbStatus.error = configErrors.join('; ');
    console.error(`Config error: ${dbStatus.error}`);
    return;
  }
  try {
    await connectDB();
  } catch (err) {
    await closeDB().catch(() => {});
    dbStatus.ready = false;
    dbStatus.error = `${err.code || 'ERROR'}: ${HINTS[err.code] || 'Database connection failed'}`;
    console.error(`MySQL connection failed (${err.code}): ${err.message}. Retrying in ${delayMs / 1000}s`);
    setTimeout(() => connectWithRetry(delayMs), delayMs).unref();
  }
};

export const closeDB = async () => {
  await pool?.end();
  pool = null;
};

/** Run a query; returns rows (SELECT) or the result header (INSERT/UPDATE/DELETE). */
export const q = async (sql, params = []) => {
  if (!pool) throw new ApiError(503, 'Database not connected. Please try again shortly.');
  return (await pool.query(sql, params))[0];
};
export const one = async (sql, params) => (await q(sql, params))[0] || null;
