import { env } from './config/env.js';
import { connectWithRetry } from './config/db.js';
import { createApp } from './app.js';
import { cloudinaryEnabled } from './config/cloudinary.js';

// Listen first so the site and /api/health respond even while the database is unavailable.
const server = createApp().listen(env.port, env.host, () => {
  console.log(`GM SPARELINK listening on ${env.host || '*'}:${env.port} (${env.isProd ? 'production' : 'development'})`);
  if (!cloudinaryEnabled) console.warn('Cloudinary is not configured: image uploads will return 503.');
});
connectWithRetry();

process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
