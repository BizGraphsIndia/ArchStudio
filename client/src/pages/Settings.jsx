import { useEffect, useState } from 'react';
import { Save, HardDrive, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { DIAGRAM_TYPES } from '../catalog/catalog.js';
import { toast } from '../components/Toast.jsx';

export function applyTheme(theme) {
  const t = theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme || 'light';
  document.documentElement.dataset.theme = t;
}

export default function Settings() {
  const { user, setUser } = useAuth();
  const [p, setP] = useState({ theme: 'light', defaultDiagramType: 'dataflow', gridSize: 20, chatIncludeDiagram: true, ...user.preferences });
  const [ai, setAi] = useState(null);
  useEffect(() => { api('/ai/status').then(setAi).catch(() => {}); }, []);
  useEffect(() => { applyTheme(p.theme); }, [p.theme]);

  const save = async () => {
    try { const r = await api('/profile', { method: 'PUT', body: { preferences: p } }); setUser(r.user); toast('Settings saved'); }
    catch (e) { toast(e.message, 'error'); }
  };
  const clearLocal = () => {
    if (!window.confirm('Clear the browser draft, chat history and recent-file list on this PC? Saved diagram files are not touched.')) return;
    ['archflow.draft', 'archflow.chat', 'archflow.recent'].forEach((k) => localStorage.removeItem(k));
    indexedDB.deleteDatabase('archflow');
    window.location.reload();
  };

  return (
    <div className="page narrow">
      <div className="page-head"><div><h1>Settings</h1><p className="muted">Preferences are saved with your profile.</p></div></div>
      <section className="card">
        <h3>Appearance & defaults</h3>
        <div className="form-grid">
          <div className="pp-field"><label>Theme</label>
            <select value={p.theme} onChange={(e) => setP({ ...p, theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option><option value="system">Follow system</option></select>
          </div>
          <div className="pp-field"><label>Default diagram type</label>
            <select value={p.defaultDiagramType} onChange={(e) => setP({ ...p, defaultDiagramType: e.target.value })}>
              {Object.values(DIAGRAM_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="pp-field"><label>Default grid size: {p.gridSize}px</label>
            <input type="range" min={5} max={100} step={5} value={p.gridSize} onChange={(e) => setP({ ...p, gridSize: Number(e.target.value) })} />
          </div>
        </div>
        <label className="pp-check"><input type="checkbox" checked={p.chatIncludeDiagram} onChange={(e) => setP({ ...p, chatIncludeDiagram: e.target.checked })} /> <span>Attach the open diagram to AI assistant questions by default</span></label>
        <button className="btn primary mt" onClick={save}><Save size={16} /> Save settings</button>
      </section>

      <section className="card">
        <h3><HardDrive size={17} /> Storage</h3>
        <ul className="plain-list">
          <li><b>Diagrams & documents</b> — saved only as files on your PC (<code>.archflow.json</code>, <code>.md</code>, <code>.html</code>, <code>.png</code>, <code>.svg</code>). Chrome and Edge save straight back to the same file; other browsers download a copy.</li>
          <li><b>Browser draft</b> — the open diagram is kept in this browser's local storage so a refresh doesn't lose work.</li>
          <li><b>Database</b> — only your account, preferences and usage counters.</li>
        </ul>
        <button className="btn ghost" onClick={clearLocal}><Trash2 size={15} /> Clear local browser data</button>
      </section>

      <section className="card">
        <h3><Sparkles size={17} /> AI provider</h3>
        {ai ? (
          <p>{ai.configured ? <>Connected to <b>{ai.provider}</b> using <code>{ai.model}</code>.</> : <>AI is <b>not configured</b>. An administrator sets <code>AI_PROVIDER</code> and the API key in <code>server/.env</code> (Anthropic, OpenAI-compatible or a local Ollama model).</>}</p>
        ) : <p className="muted">Checking…</p>}
        <p className="muted small">When you use AI features, a summary of the open diagram (labels, descriptions, properties) is sent to that provider to produce the answer. Choose Ollama to keep everything on your own machine.</p>
      </section>
    </div>
  );
}
