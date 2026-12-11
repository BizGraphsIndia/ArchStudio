import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { repo } from '../db/repo.js';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { publicUser } from './auth.js';

const router = Router();
router.use(requireAuth);

const clip = (v, n) => (v === undefined || v === null ? undefined : String(v).slice(0, n));

router.get('/', async (req, res, next) => {
  try {
    const user = await repo().findUserById(req.userId);
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
});

router.put('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const patch = {
      full_name: clip(b.fullName, 150),
      job_title: clip(b.jobTitle, 150),
      company: clip(b.company, 150),
      bio: clip(b.bio, 2000),
      avatar_color: /^#[0-9a-fA-F]{6}$/.test(b.avatarColor || '') ? b.avatarColor : undefined,
      preferences: b.preferences && typeof b.preferences === 'object' ? JSON.stringify(b.preferences).slice(0, 8000) : undefined,
    };
    Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
    if (patch.full_name !== undefined && !patch.full_name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
    if (Object.keys(patch).length) await repo().updateUser(req.userId, patch);
    const user = await repo().findUserById(req.userId);
    res.json({ user: publicUser(user) });
  } catch (e) { next(e); }
});

router.put('/password', async (req, res, next) => {
  try {
    const { currentPassword = '', newPassword = '' } = req.body || {};
    const user = await repo().findUserById(req.userId);
    if (!(await bcrypt.compare(String(currentPassword), user.password_hash))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    if (String(newPassword).length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
    await repo().updateUser(req.userId, { password_hash: await bcrypt.hash(String(newPassword), config.bcryptRounds) });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/', async (req, res, next) => {
  try {
    const { password = '' } = req.body || {};
    const user = await repo().findUserById(req.userId);
    if (user.role === 'admin') {
      if ((await repo().countAdmins()) <= 1) return res.status(400).json({ error: 'You are the only administrator. Make another user an administrator first.' });
    }
    if (!(await bcrypt.compare(String(password), user.password_hash))) {
      return res.status(400).json({ error: 'Password is incorrect' });
    }
    await repo().deleteUser(req.userId);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
