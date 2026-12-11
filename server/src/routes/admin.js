import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { repo } from '../db/repo.js';
import { toIso } from '../db/util.js';
import { config } from '../config.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const adminCount = () => repo().countAdmins();

// All users with their activity totals
router.get('/users', async (req, res, next) => {
  try {
    const users = await repo().listUsers();
    const counts = await repo().eventCountsByUser();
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
    const u = await repo().findUserById(id);
    if (!u) return res.status(404).json({ error: 'User not found' });
    if (u.role === 'admin' && role === 'user' && (await adminCount()) <= 1) return res.status(400).json({ error: 'At least one administrator is required.' });
    await repo().updateUser(id, { role });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.put('/users/:id/password', async (req, res, next) => {
  try {
    const pw = String(req.body?.password || '');
    if (pw.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    const n = await repo().updateUser(Number(req.params.id), { password_hash: await bcrypt.hash(pw, config.bcryptRounds) });
    if (!n) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (id === req.userId) return res.status(400).json({ error: 'Use My Profile to delete your own account.' });
    const u = await repo().findUserById(id);
    if (!u) return res.status(404).json({ error: 'User not found' });
    if (u.role === 'admin' && (await adminCount()) <= 1) return res.status(400).json({ error: 'At least one administrator is required.' });
    await repo().deleteUser(id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
