import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, toIso } from '../db/knex.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const adminCount = async () => Number((await db('users').where({ role: 'admin' }).count({ n: '*' }).first()).n);

// All users with their activity totals
router.get('/users', async (req, res, next) => {
  try {
    const users = await db('users').select('id', 'email', 'full_name', 'job_title', 'company', 'role', 'avatar_color', 'created_at', 'last_login_at').orderBy('id');
    const counts = await db('usage_events').select('user_id', 'event_type').count({ n: '*' }).groupBy('user_id', 'event_type');
    const by = {};
    for (const c of counts) (by[c.user_id] ||= {})[c.event_type] = Number(c.n);
    res.json({
      users: users.map((u) => ({
        id: u.id, email: u.email, fullName: u.full_name, jobTitle: u.job_title || '', company: u.company || '',
        role: u.role || 'user', avatarColor: u.avatar_color, createdAt: toIso(u.created_at), lastLoginAt: toIso(u.last_login_at),
        stats: by[u.id] || {},
      })),
    });
  } catch (e) { next(e); }
});

router.put('/users/:id/role', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    const u = await db('users').where({ id }).first();
    if (!u) return res.status(404).json({ error: 'User not found' });
    if (u.role === 'admin' && role === 'user' && (await adminCount()) <= 1) return res.status(400).json({ error: 'At least one administrator is required.' });
    await db('users').where({ id }).update({ role });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.put('/users/:id/password', async (req, res, next) => {
  try {
    const pw = String(req.body?.password || '');
    if (pw.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    const n = await db('users').where({ id: Number(req.params.id) }).update({ password_hash: await bcrypt.hash(pw, 12) });
    if (!n) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.userId) return res.status(400).json({ error: 'Use My Profile to delete your own account.' });
    const u = await db('users').where({ id }).first();
    if (!u) return res.status(404).json({ error: 'User not found' });
    if (u.role === 'admin' && (await adminCount()) <= 1) return res.status(400).json({ error: 'At least one administrator is required.' });
    await db('usage_events').where({ user_id: id }).del();
    await db('users').where({ id }).del();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
