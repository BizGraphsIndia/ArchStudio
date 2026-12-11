import { db } from './knex.js';

/** Repository on Knex (SQLite file, PostgreSQL or MySQL). */
export const knexRepo = {
  findUserById: (id) => db('users').where({ id }).first(),
  findUserByEmail: (email) => db('users').where({ email }).first(),
  async createUser(data) {
    const inserted = await db('users').insert(data).returning('id');
    // pg returns [{id}], mysql/sqlite return [id]
    return typeof inserted[0] === 'object' ? inserted[0].id : inserted[0];
  },
  updateUser: (id, patch) => db('users').where({ id }).update(patch),
  async deleteUser(id) {
    await db('usage_events').where({ user_id: id }).del();
    await db('users').where({ id }).del();
  },
  async countAdmins() {
    return Number((await db('users').where({ role: 'admin' }).count({ n: '*' }).first()).n);
  },
  listUsers: () => db('users').select('id', 'email', 'full_name', 'job_title', 'company', 'role', 'avatar_color', 'created_at', 'last_login_at').orderBy('id'),
  eventCountsByUser: () => db('usage_events').select('user_id', 'event_type').count({ n: '*' }).groupBy('user_id', 'event_type'),

  insertEvent: (row) => db('usage_events').insert(row),
  eventsSince: (userId, since) => db('usage_events')
    .where('user_id', userId).andWhere('created_at', '>=', since).orderBy('created_at', 'asc')
    .select('event_type', 'diagram_type', 'element_count', 'meta', 'created_at'),
  eventCountsForUser: (userId) => db('usage_events').where('user_id', userId).select('event_type').count({ n: '*' }).groupBy('event_type'),
  recentEvents: (userId, limit) => db('usage_events')
    .where('user_id', userId).whereNot('event_type', 'page_view').orderBy('created_at', 'desc').limit(limit)
    .select('id', 'event_type', 'diagram_type', 'element_count', 'created_at'),
};
