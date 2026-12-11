/**
 * Create (or promote) an administrator in the Cloudflare D1 database.
 *
 *   npm run cf:create-admin -- someone@company.com            (production database)
 *   npm run cf:create-admin -- someone@company.com --local    (local "wrangler dev" database)
 *
 * Asks for the name and password; only a bcrypt hash of the password is sent to D1.
 */
import readline from 'node:readline';
import { stdin as input, stdout as output } from 'node:process';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const args = process.argv.slice(2);
const local = args.includes('--local');
const email = (args.find((a) => !a.startsWith('--')) || '').trim().toLowerCase();
const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;

// One readline interface for all questions (also works when answers are piped in).
const rl = readline.createInterface({ input, output, terminal: !!input.isTTY });
const lines = rl[Symbol.asyncIterator]();
let masked = false;
const write = (rl._writeToOutput || ((s) => output.write(s))).bind(rl);
rl._writeToOutput = (s) => (masked && !/[\r\n]/.test(s) ? output.write('*'.repeat(s.length)) : write(s));
async function ask(q, hidden = false) {
  output.write(q);
  masked = hidden;
  const { value = '' } = await lines.next();
  masked = false;
  if (hidden && !input.isTTY) output.write('\n');
  return value.trim();
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

async function main() {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Usage: npm run cf:create-admin -- someone@company.com [--local]');
  const name = (await ask('Full name [Administrator]: ')) || 'Administrator';
  const pw = await ask('Password (min. 8 characters): ', true);
  if (pw.length < 8) throw new Error('Password must be at least 8 characters');
  rl.close();
  const hash = await bcrypt.hash(pw, rounds);
  const now = Date.now();
  const sql =
    `INSERT INTO users (email, password_hash, full_name, role, avatar_color, preferences, created_at) ` +
    `VALUES (${q(email)}, ${q(hash)}, ${q(name)}, 'admin', '#1d4ed8', '{}', ${now}) ` +
    `ON CONFLICT(email) DO UPDATE SET role = 'admin', password_hash = excluded.password_hash;`;
  const file = path.join(os.tmpdir(), `archflow-admin-${now}.sql`);
  fs.writeFileSync(file, sql);
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'archflow', local ? '--local' : '--remote', `--file="${file}"`, '--yes'],
    { stdio: 'inherit', shell: true });
  fs.rmSync(file, { force: true });
  if (r.status !== 0) throw new Error('wrangler d1 execute failed (see above)');
  console.log(`\n✓ ${email} is an administrator in the ${local ? 'local' : 'Cloudflare'} D1 database`);
}

main().catch((e) => { rl.close(); console.error('✗', e.message); process.exit(1); });
