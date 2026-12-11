import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { ensureSchema, isSqlite, sqliteFile } from './db/knex.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import statsRoutes from './routes/stats.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';

if (config.jwtSecret === 'dev-secret-change-me' || config.jwtSecret === 'change-me-to-a-long-random-string') {
  console.warn('[config] WARNING: JWT_SECRET is not set to a unique value. Run "npm run db:setup" or set it in server/.env');
}

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 50 }), authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);

// In production, serve the built React app from ../client/dist
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

ensureSchema()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`ArchFlow API running on http://localhost:${config.port}`);
      console.log(`Database: ${isSqlite ? `SQLite file ${sqliteFile}` : `${config.db.client} ${config.db.host}:${config.db.port}/${config.db.database}`}`);
    });
  })
  .catch((e) => {
    console.error('Could not connect to the database. Check DB_* settings in server/.env\n', e.message);
    process.exit(1);
  });
