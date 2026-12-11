/** Dates come back as Date (pg/mysql), epoch ms (SQLite / D1) or strings - always return ISO strings. */
export const toIso = (v) => (v === null || v === undefined ? null : new Date(typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v).toISOString());
