import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export async function requireAdmin(req, res, next) {
  const { db } = await import('../db/knex.js');
  const u = await db('users').where({ id: req.userId }).first('role');
  if (u?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required' });
  next();
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = Number(payload.sub);
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired, please sign in again' });
  }
}
