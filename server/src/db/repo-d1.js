import { USER_COLUMNS } from './repo.js';

/**
 * Repository on Cloudflare D1. Dates are stored as epoch milliseconds, like the local SQLite file.
 * @param {D1Database} DB the D1 binding
 */
export function d1Repo(DB) {
  const ms = (v) => (v instanceof Date ? v.getTime() : v);
  const all = async (sql, ...args) => (await DB.prepare(sql).bind(...args).all()).results || [];
  const first = (sql, ...args) => DB.prepare(sql).bind(...args).first();
  const run = (sql, ...args) => DB.prepare(sql).bind(...args).run();

  return {
    findUserById: (id) => first('SELECT * FROM users WHERE id = ?', Number(id)),
    findUserByEmail: (email) => first('SELECT * FROM users WHERE email = ?', email),
    async createUser(data) {
      const cols = Object.keys(data).filter((k) => USER_COLUMNS.includes(k));
      const r = await run(`INSERT INTO users (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...cols.map((k) => ms(data[k]) ?? null));
      return r.meta.last_row_id;
    },
    async updateUser(id, patch) {
      const cols = Object.keys(patch).filter((k) => USER_COLUMNS.includes(k));
      if (!cols.length) return 0;
      const r = await run(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, ...cols.map((k) => ms(patch[k]) ?? null), Number(id));
      return r.meta.changes;
    },
    async deleteUser(id) {
      await DB.batch([
        DB.prepare('DELETE FROM usage_events WHERE user_id = ?').bind(Number(id)),
        DB.prepare('DELETE FROM users WHERE id = ?').bind(Number(id)),
      ]);
    },
    async countAdmins() {
      return Number((await first("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'")).n);
    },
    listUsers: () => all('SELECT id, email, full_name, job_title, company, role, avatar_color, created_at, last_login_at FROM users ORDER BY id'),
    eventCountsByUser: () => all('SELECT user_id, event_type, COUNT(*) AS n FROM usage_events GROUP BY user_id, event_type'),

    insertEvent: (row) => run(
      'INSERT INTO usage_events (user_id, event_type, diagram_type, element_count, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      row.user_id, row.event_type, row.diagram_type ?? null, row.element_count ?? null, row.meta ?? null, ms(row.created_at),
    ),
    eventsSince: (userId, since) => all(
      'SELECT event_type, diagram_type, element_count, meta, created_at FROM usage_events WHERE user_id = ? AND created_at >= ? ORDER BY created_at ASC',
      userId, ms(since),
    ),
    eventCountsForUser: (userId) => all('SELECT event_type, COUNT(*) AS n FROM usage_events WHERE user_id = ? GROUP BY event_type', userId),
    recentEvents: (userId, limit) => all(
      "SELECT id, event_type, diagram_type, element_count, created_at FROM usage_events WHERE user_id = ? AND event_type <> 'page_view' ORDER BY created_at DESC LIMIT ?",
      userId, limit,
    ),
  };
}
