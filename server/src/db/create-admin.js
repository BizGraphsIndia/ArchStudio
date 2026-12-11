/**
 * Create an administrator, or promote an existing user to administrator.
 *   npm run create-admin                      (asks for email, name and password)
 *   npm run create-admin -- you@company.com   (asks for the rest)
 * Only a bcrypt hash of the password is stored.
 */
import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { db, ensureSchema } from './knex.js';

async function ask(q, hidden = false) {
  const rl = readline.createInterface({ input, output, terminal: true });
  if (hidden) rl._writeToOutput = function (s) { output.write(s.includes(q) ? s : '*'); };
  const a = await rl.question(q);
  rl.close();
  if (hidden) output.write('\n');
  return a.trim();
}

async function main() {
  await ensureSchema();
  const email = (process.argv[2] || (await ask('Admin email: '))).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email');
  const existing = await db('users').where({ email }).first();
  if (existing) {
    await db('users').where({ id: existing.id }).update({ role: 'admin' });
    const pw = await ask('New password (leave empty to keep the current one): ', true);
    if (pw) {
      if (pw.length < 8) throw new Error('Password must be at least 8 characters');
      await db('users').where({ id: existing.id }).update({ password_hash: await bcrypt.hash(pw, 12) });
    }
    console.log(`✓ ${email} is now an administrator`);
  } else {
    const name = (await ask('Full name [Administrator]: ')) || 'Administrator';
    const pw = await ask('Password (min. 8 characters): ', true);
    if (pw.length < 8) throw new Error('Password must be at least 8 characters');
    await db('users').insert({ email, full_name: name, password_hash: await bcrypt.hash(pw, 12), role: 'admin', preferences: '{}', created_at: new Date() });
    console.log(`✓ created administrator ${email}`);
  }
  await db.destroy();
}

main().catch(async (e) => { console.error('✗', e.message); await db.destroy(); process.exit(1); });
