/**
 * One-time database setup without Docker.
 * Creates the ArchFlow database user + database on a locally installed PostgreSQL or MySQL,
 * then creates the tables.
 *
 *   npm run db:setup
 *
 * Uses DB_* from server/.env for the ArchFlow user/database, and an administrator account
 * (DB_ADMIN_USER / DB_ADMIN_PASSWORD in .env, or you are asked for them).
 */
import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import knexLib from 'knex';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

// Replace a placeholder JWT_SECRET in server/.env with a random one
const envFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env');
if (fs.existsSync(envFile)) {
  const txt = fs.readFileSync(envFile, 'utf8');
  if (/^JWT_SECRET=(change-me-to-a-long-random-string|dev-secret-change-me)?\s*$/m.test(txt)) {
    const secret = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(envFile, txt.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`));
    config.jwtSecret = secret;
    console.log('✓ generated a random JWT_SECRET in server/.env');
  }
}

const c = config.db;
const isPg = c.client === 'pg';
const ident = /^[A-Za-z_][A-Za-z0-9_]*$/;

async function ask(question, fallback, hidden = false) {
  if (fallback) return fallback;
  const rl = readline.createInterface({ input, output, terminal: true });
  if (hidden) {
    // mask typed characters
    rl._writeToOutput = function (s) { if (s.includes(question)) output.write(s); else output.write('*'); };
  }
  const a = await rl.question(question);
  rl.close();
  if (hidden) output.write('\n');
  return a;
}

async function main() {
  if (c.client === 'better-sqlite3') {
    const { db, ensureSchema, sqliteFile } = await import('./knex.js');
    await ensureSchema();
    await db.destroy();
    console.log(`\n✓ SQLite database ready: ${sqliteFile}\n  No database server needed. Start the app with:  npm run dev\n`);
    return;
  }
  if (!ident.test(c.user) || !ident.test(c.database)) {
    throw new Error('DB_USER and DB_NAME may only contain letters, digits and underscores.');
  }
  console.log(`\nArchFlow database setup (${isPg ? 'PostgreSQL' : 'MySQL'} on ${c.host}:${c.port})`);
  console.log(`Will create user "${c.user}" and database "${c.database}" if they do not exist.\n`);

  const adminUser = await ask(`Administrator user [${isPg ? 'postgres' : 'root'}]: `, process.env.DB_ADMIN_USER) || (isPg ? 'postgres' : 'root');
  const adminPassword = await ask('Administrator password: ', process.env.DB_ADMIN_PASSWORD, true);

  const admin = knexLib({
    client: c.client,
    connection: { host: c.host, port: c.port, user: adminUser, password: adminPassword, ...(isPg ? { database: 'postgres' } : {}) },
    pool: { min: 0, max: 1 },
  });

  try {
    if (isPg) {
      const role = await admin.raw('SELECT 1 FROM pg_roles WHERE rolname = ?', [c.user]);
      if (!role.rows.length) {
        await admin.raw(`CREATE ROLE ${c.user} LOGIN PASSWORD ${admin.raw('?', [c.password]).toQuery()}`);
        console.log(`✓ created user ${c.user}`);
      } else {
        await admin.raw(`ALTER ROLE ${c.user} WITH LOGIN PASSWORD ${admin.raw('?', [c.password]).toQuery()}`);
        console.log(`✓ user ${c.user} exists (password updated from .env)`);
      }
      const dbx = await admin.raw('SELECT 1 FROM pg_database WHERE datname = ?', [c.database]);
      if (!dbx.rows.length) {
        await admin.raw(`CREATE DATABASE ${c.database} OWNER ${c.user} ENCODING 'UTF8'`);
        console.log(`✓ created database ${c.database}`);
      } else console.log(`✓ database ${c.database} exists`);
    } else {
      await admin.raw(`CREATE DATABASE IF NOT EXISTS \`${c.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      for (const host of ['localhost', '127.0.0.1', '%']) {
        await admin.raw(`CREATE USER IF NOT EXISTS ?@? IDENTIFIED BY ?`, [c.user, host, c.password]);
        await admin.raw(`ALTER USER ?@? IDENTIFIED BY ?`, [c.user, host, c.password]);
        await admin.raw(`GRANT ALL PRIVILEGES ON \`${c.database}\`.* TO ?@?`, [c.user, host]);
      }
      await admin.raw('FLUSH PRIVILEGES');
      console.log(`✓ database ${c.database} and user ${c.user} ready`);
    }
  } finally {
    await admin.destroy();
  }

  // create tables as the ArchFlow user
  const { db, ensureSchema } = await import('./knex.js');
  await ensureSchema();
  await db.destroy();
  console.log('✓ tables ready\n\nDone. Start the app with:  npm run dev\n');
}

main().catch((e) => {
  console.error('\n✗ Setup failed:', e.message);
  if (/ECONNREFUSED/.test(e.message)) console.error('  The database server is not running or not on this host/port. Check DB_HOST / DB_PORT in server/.env.');
  if (/password authentication|Access denied/i.test(e.message)) console.error('  Wrong administrator user or password.');
  process.exit(1);
});
