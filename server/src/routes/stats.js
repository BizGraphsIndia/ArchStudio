import { Router } from 'express';
import { db, toIso } from '../db/knex.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Only these events are accepted from the client. No diagram content is ever stored.
export const EVENT_TYPES = [
  'register', 'login', 'logout',
  'diagram_created', 'diagram_opened', 'diagram_saved', 'diagram_exported',
  'template_used', 'doc_generated', 'doc_exported',
  'ai_doc_generated', 'chat_message', 'page_view',
];

export async function logEvent(userId, type, { diagramType = null, elementCount = null, meta = null } = {}) {
  try {
    await db('usage_events').insert({
      user_id: userId,
      event_type: type,
      diagram_type: diagramType ? String(diagramType).slice(0, 32) : null,
      element_count: Number.isFinite(elementCount) ? Math.round(elementCount) : null,
      meta: meta ? JSON.stringify(meta).slice(0, 4000) : null,
      created_at: new Date(),
    });
  } catch (e) {
    console.error('[stats] could not log event', type, e.message);
  }
}

router.use(requireAuth);

router.post('/event', async (req, res) => {
  const { type, diagramType, elementCount, meta } = req.body || {};
  if (!EVENT_TYPES.includes(type)) return res.status(400).json({ error: 'Unknown event type' });
  // meta may only contain small scalar values / counters (e.g. element-type counts, page names)
  let safeMeta = null;
  if (meta && typeof meta === 'object') {
    safeMeta = {};
    for (const [k, v] of Object.entries(meta).slice(0, 60)) {
      if (typeof v === 'number' || typeof v === 'boolean') safeMeta[k.slice(0, 60)] = v;
      else if (typeof v === 'string') safeMeta[k.slice(0, 60)] = v.slice(0, 80);
      else if (v && typeof v === 'object') {
        safeMeta[k.slice(0, 60)] = Object.fromEntries(
          Object.entries(v).slice(0, 80).filter(([, n]) => typeof n === 'number').map(([kk, n]) => [kk.slice(0, 60), n])
        );
      }
    }
  }
  await logEvent(req.userId, type, { diagramType, elementCount: Number(elementCount), meta: safeMeta });
  res.json({ ok: true });
});

router.get('/summary', async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const since = new Date(Date.now() - days * 86400000);
    const rows = await db('usage_events')
      .where('user_id', req.userId)
      .andWhere('created_at', '>=', since)
      .orderBy('created_at', 'asc')
      .select('event_type', 'diagram_type', 'element_count', 'meta', 'created_at');

    const allTime = await db('usage_events')
      .where('user_id', req.userId)
      .select('event_type')
      .count({ n: '*' })
      .groupBy('event_type');

    const byType = {};
    const byDay = {};
    const diagramTypes = {};
    const elementTypes = {};
    const pages = {};
    let elementsPlaced = 0;

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      byDay[d] = { date: d, total: 0, diagrams: 0, ai: 0, logins: 0 };
    }

    for (const r of rows) {
      byType[r.event_type] = (byType[r.event_type] || 0) + 1;
      const d = new Date(r.created_at).toISOString().slice(0, 10);
      if (byDay[d]) {
        byDay[d].total++;
        if (r.event_type.startsWith('diagram_')) byDay[d].diagrams++;
        if (r.event_type === 'ai_doc_generated' || r.event_type === 'chat_message') byDay[d].ai++;
        if (r.event_type === 'login') byDay[d].logins++;
      }
      if (r.diagram_type && (r.event_type === 'diagram_created' || r.event_type === 'diagram_saved')) {
        diagramTypes[r.diagram_type] = (diagramTypes[r.diagram_type] || 0) + 1;
      }
      let meta = null;
      try { meta = r.meta ? JSON.parse(r.meta) : null; } catch { /* ignore */ }
      if (r.event_type === 'diagram_saved' && meta?.elementTypes) {
        for (const [k, n] of Object.entries(meta.elementTypes)) elementTypes[k] = (elementTypes[k] || 0) + n;
        elementsPlaced += Number(r.element_count) || 0;
      }
      if (r.event_type === 'page_view' && meta?.page) pages[meta.page] = (pages[meta.page] || 0) + 1;
    }

    const user = await db('users').where({ id: req.userId }).first('created_at', 'last_login_at');

    res.json({
      days,
      memberSince: toIso(user?.created_at),
      lastLoginAt: toIso(user?.last_login_at),
      totals: byType,
      allTime: Object.fromEntries(allTime.map((r) => [r.event_type, Number(r.n)])),
      timeline: Object.values(byDay),
      diagramTypes,
      elementTypes: Object.entries(elementTypes).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([type, count]) => ({ type, count })),
      pages,
      elementsPlaced,
    });
  } catch (e) { next(e); }
});

router.get('/recent', async (req, res, next) => {
  try {
    const rows = await db('usage_events')
      .where('user_id', req.userId)
      .whereNot('event_type', 'page_view')
      .orderBy('created_at', 'desc')
      .limit(Math.min(Number(req.query.limit) || 20, 100))
      .select('id', 'event_type', 'diagram_type', 'element_count', 'created_at');
    res.json({ events: rows.map((r) => ({ ...r, created_at: toIso(r.created_at) })) });
  } catch (e) { next(e); }
});

export default router;
