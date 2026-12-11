import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, toIso } from '../db/knex.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { logEvent } from './stats.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function publicUser(u) {
  if (!u) return null;
  let preferences = {};
  try { preferences = u.preferences ? JSON.parse(u.preferences) : {}; } catch { /* ignore */ }
  return {
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    jobTitle: u.job_title || '',
    company: u.company || '',
    bio: u.bio || '',
    avatarColor: u.avatar_color || '#2563eb',
    role: u.role || 'user',
    preferences,
    createdAt: toIso(u.created_at),
    lastLoginAt: toIso(u.last_login_at),
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const fullName = String(req.body.fullName || '').trim();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    if (!fullName) return res.status(400).json({ error: 'Please enter your name' });

    const existing = await db('users').where({ email }).first();
    if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

    const password_hash = await bcrypt.hash(password, 12);
    const now = new Date();
    const inserted = await db('users')
      .insert({ email, password_hash, full_name: fullName, created_at: now, last_login_at: now, preferences: '{}' })
      .returning('id');
    // pg returns [{id}], mysql returns [id]
    const id = typeof inserted[0] === 'object' ? inserted[0].id : inserted[0];
    const user = await db('users').where({ id }).first();
    await logEvent(id, 'register');
    await logEvent(id, 'login');
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await db('users').where({ email }).first();
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }
    await db('users').where({ id: user.id }).update({ last_login_at: new Date() });
    await logEvent(user.id, 'login');
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await db('users').where({ id: req.userId }).first();
    if (!user) return res.status(401).json({ error: 'Account not found' });
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
});

export default router;
