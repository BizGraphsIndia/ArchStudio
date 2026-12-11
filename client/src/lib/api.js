const TOKEN_KEY = 'archflow.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'content-type': 'application/json' };
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the ArchFlow server. Is it running (npm run dev)?');
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  if (res.status === 401 && token && !path.startsWith('/auth/')) {
    setToken(null);
    window.dispatchEvent(new Event('archflow:logout'));
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** Fire-and-forget usage tracking. Only event names and counters are sent - never diagram content. */
export function track(type, { diagramType, elementCount, meta } = {}) {
  if (!getToken()) return;
  api('/stats/event', { method: 'POST', body: { type, diagramType, elementCount, meta } }).catch(() => {});
}
