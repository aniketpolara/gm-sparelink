import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { env, configErrors } from './config/env.js';
import { dbStatus } from './config/db.js';
import { cloudinaryEnabled } from './config/cloudinary.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import routes from './routes/index.js';

export const createApp = () => {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind one reverse proxy (Render/Nginx) so rate limits see the client IP

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https://res.cloudinary.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        },
      },
    })
  );
  app.use(cors({ origin: env.corsOrigins, credentials: false }));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }));

  // Deployment diagnostics: reports problems by code/hint only, never secrets.
  app.get('/api/health', (_req, res) => {
    const ok = dbStatus.ready && !configErrors.length;
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      database: dbStatus.ready ? 'connected' : dbStatus.error || 'connecting',
      cloudinary: cloudinaryEnabled ? 'configured' : 'not configured',
      ...(configErrors.length && { config: configErrors }),
    });
  });
  app.use('/api', routes);
  app.use('/api', notFoundHandler);

  // Serve the built React app (frontend/dist) from the same server, with SPA fallback.
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { maxAge: '7d', index: false }));
    app.get('/{*splat}', (_req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html')));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};
