/**
 * Data-access layer used by the routes. Two implementations:
 *   repo-knex.js - Node server (SQLite file, PostgreSQL or MySQL via Knex)
 *   repo-d1.js   - Cloudflare Workers (D1 database)
 * The entry point (index.js or worker.js) chooses one with setRepo().
 */
let current = null;
export const setRepo = (r) => { current = r; };
export const repo = () => {
  if (!current) throw new Error('Database is not initialised');
  return current;
};

/** Columns a user row may be updated with. */
export const USER_COLUMNS = ['email', 'password_hash', 'full_name', 'job_title', 'company', 'bio', 'avatar_color', 'role', 'preferences', 'created_at', 'last_login_at'];
