// Node server (local PC or any Node host). Cloudflare Workers use worker.js instead.
import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config, loadConfig } from './config.js';
import { ensureSchema, isSqlite, sqliteFile } from './db/knex.js';
import { setRepo } from './db/repo.js';
import { knexRepo } from './db/repo-knex.js';
import { createApp, finishApp } from './app.js';

loadConfig(process.env);
if (config.jwtSecret === 'dev-secret-change-me' || config.jwtSecret === 'change-me-to-a-long-random-string') {
  console.warn('[config] WARNING: JWT_SECRET is not set to a unique value. Run "npm run db:setup" or set it in server/.env');
}

setRepo(knexRepo);
const app = createApp({
  limiters: {
    auth: rateLimit({ windowMs: 15 * 60_000, limit: 50 }),
    ai: rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }),
  },
});

// In production, serve the built React app from ../client/dist
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}
finishApp(app);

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
