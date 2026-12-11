import 'dotenv/config';
import { db, ensureSchema } from './knex.js';

ensureSchema()
  .then(() => {
    console.log('[db] schema is up to date');
    return db.destroy();
  })
  .catch((e) => {
    console.error('[db] migration failed:', e.message);
    process.exit(1);
  });
