import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import statsRoutes from './routes/stats.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';

/**
 * Build the Express API. Shared by the Node server (index.js) and the Cloudflare Worker (worker.js).
 * @param {{ limiters?: { auth?: Function, ai?: Function } }} opts optional rate-limit middlewares (Node only)
 */
export function createApp({ limiters = {} } = {}) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '2mb' }));

  const pass = (req, res, next) => next();
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', limiters.auth || pass, authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/ai', limiters.ai || pass, aiRoutes);
  app.use('/api/admin', adminRoutes);
  return app;
}

/** Final handlers: JSON 404 for unknown API paths and the error handler. */
export function finishApp(app) {
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[error]', err.message);
    res.status(err.status || 500).json({ error: err.message || 'Server error' });
  });
  return app;
}
