import fs from 'node:fs';

// Load backend/.env when present (local dev). On Hostinger, set variables in hPanel instead.
const envFile = new URL('../../.env', import.meta.url);
if (fs.existsSync(envFile) && typeof process.loadEnvFile === 'function') process.loadEnvFile(envFile);

// Missing config is collected (not thrown) so the server can still start and report it at /api/health.
export const configErrors = [];
const required = (name, fallback) => {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') configErrors.push(`Missing env var: ${name}`);
  return v;
};

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  isProd,
  port: Number(process.env.PORT || 5000),
  host: process.env.HOST || undefined, // e.g. 127.0.0.1 behind nginx
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER', isProd ? undefined : 'root'),
    password: process.env.DB_PASSWORD ?? '',
    name: required('DB_NAME', isProd ? undefined : 'gm_sparelink'),
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  },
  jwtSecret: required('JWT_SECRET', isProd ? undefined : 'dev-only-insecure-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || 'gm-sparelink',
  },
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 5),
};

if (isProd && env.jwtSecret && env.jwtSecret.length < 32) configErrors.push('JWT_SECRET must be at least 32 characters');
