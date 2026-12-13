import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { cloudinaryEnabled } from './config/cloudinary.js';

await connectDB();
const server = createApp().listen(env.port, () => {
  console.log(`GM SPARELINK API listening on :${env.port}`);
  if (!cloudinaryEnabled) console.warn('Cloudinary is not configured: image uploads will return 503.');
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
