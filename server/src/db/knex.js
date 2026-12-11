import knexLib from 'knex';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

/** Dates come back as Date (pg/mysql) or epoch ms (SQLite) - always return ISO strings. */
export const toIso = (v) => (v === null || v === undefined ? null : new Date(typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v).toISOString());

export const isSqlite = config.db.client === 'better-sqlite3';

// SQLite file path is resolved relative to the server folder
const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const sqliteFile = path.resolve(serverDir, config.db.file);

function connectionConfig() {
  if (isSqlite) {
    fs.mkdirSync(path.dirname(sqliteFile), { recursive: true });
    return {
      client: 'better-sqlite3',
      connection: { filename: sqliteFile },
      useNullAsDefault: true,
      pool: {
        afterCreate: (conn, done) => {
          conn.pragma('journal_mode = WAL');
          conn.pragma('foreign_keys = ON');
          done();
        },
      },
    };
  }
  return {
    client: config.db.client,
    connection: {
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
    },
    pool: { min: 0, max: 10 },
  };
}

export const db = knexLib(connectionConfig());

/** Create tables if they don't exist. Works on PostgreSQL and MySQL. */
export async function ensureSchema() {
  if (!(await db.schema.hasTable('users'))) {
    await db.schema.createTable('users', (t) => {
      t.increments('id').primary();
      t.string('email', 255).notNullable().unique();
      t.string('password_hash', 255).notNullable();
      t.string('full_name', 150).notNullable();
      t.string('job_title', 150);
      t.string('company', 150);
      t.text('bio');
      t.string('avatar_color', 16).defaultTo('#2563eb');
      t.string('role', 16).notNullable().defaultTo('user'); // 'admin' | 'user'
      t.text('preferences'); // JSON string
      t.timestamp('created_at').notNullable().defaultTo(db.fn.now());
      t.timestamp('last_login_at').nullable();
    });
    console.log('[db] created table users');
  }
  if (!(await db.schema.hasColumn('users', 'role'))) {
    await db.schema.alterTable('users', (t) => { t.string('role', 16).notNullable().defaultTo('user'); });
    console.log('[db] added column users.role');
  }
  if (!(await db.schema.hasTable('usage_events'))) {
    await db.schema.createTable('usage_events', (t) => {
      t.bigIncrements('id').primary();
      t.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      t.string('event_type', 64).notNullable();
      t.string('diagram_type', 32).nullable();
      t.integer('element_count').nullable();
      t.text('meta').nullable(); // JSON string - never diagram content
      t.timestamp('created_at').notNullable().defaultTo(db.fn.now());
      t.index(['user_id', 'created_at'], 'idx_usage_user_time');
      t.index(['event_type'], 'idx_usage_type');
    });
    console.log('[db] created table usage_events');
  }
  await applyAdminSeed();
}

/**
 * One-time administrator seed: if server/data/seed-admin.json exists, create (or promote) that user
 * as administrator with the given bcrypt password hash, then delete the seed file.
 * Works for SQLite, PostgreSQL and MySQL. The file never contains a plain-text password.
 */
async function applyAdminSeed() {
  const seedFile = path.resolve(serverDir, 'data/seed-admin.json');
  if (!fs.existsSync(seedFile)) return;
  try {
    const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const email = String(seed.email || '').trim().toLowerCase();
    if (!email || !/^\$2[aby]\$\d\d\$/.test(seed.passwordHash || '')) throw new Error('seed file is incomplete');
    const existing = await db('users').where({ email }).first();
    if (existing) {
      await db('users').where({ id: existing.id }).update({ role: 'admin', password_hash: seed.passwordHash });
      console.log(`[db] ${email} promoted to administrator (password set from seed)`);
    } else {
      await db('users').insert({
        email, full_name: seed.fullName || 'Administrator', company: seed.company || null,
        password_hash: seed.passwordHash, role: 'admin', avatar_color: '#1d4ed8', preferences: '{}', created_at: new Date(),
      });
      console.log(`[db] created administrator ${email}`);
    }
    fs.unlinkSync(seedFile);
  } catch (e) {
    console.error('[db] admin seed not applied:', e.message);
  }
}
