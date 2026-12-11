import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { FilePlus2, FolderOpen, PenTool, Clock, X, FileText, Bot, Activity, ArrowRight } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { useShallow } from 'zustand/react/shallow';
import { useDiagram } from '../lib/store.js';
import { getRecent, forgetRecent } from '../lib/fileio.js';
import { openDiagram, newDiagram, applyTemplate } from '../lib/actions.js';
import { api } from '../lib/api.js';
import { DIAGRAM_TYPES } from '../catalog/catalog.js';
import { TEMPLATES } from '../lib/templates.js';
import { TYPE_ICONS } from '../components/NewDiagramDialog.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { openNew, openChat } = useOutletContext();
  const draft = useDiagram(useShallow((s) => ({ name: s.meta.name, n: s.nodes.length, type: s.meta.type, dirty: s.dirty })));
  const [recent, setRecent] = useState(getRecent());
  const [stats, setStats] = useState(null);

  useEffect(() => { api('/stats/summary?days=30').then(setStats).catch(() => {}); }, []);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const t = stats?.totals || {};

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{greet}, {user.fullName.split(' ')[0]}</h1>
          <p className="muted">Design data flows, control flows, mind maps and architectures. Everything you create stays on this PC.</p>
        </div>
        <div className="row-gap">
          <button className="btn ghost" onClick={() => openDiagram().then((ok) => ok && navigate('/editor'))}><FolderOpen size={16} /> Open from PC</button>
          <button className="btn primary" onClick={openNew}><FilePlus2 size={16} /> New diagram</button>
        </div>
      </div>

      <div className="kpi-row">
        <div className="kpi"><span>Diagrams created (30d)</span><b>{t.diagram_created || 0}</b></div>
        <div className="kpi"><span>Saves to PC (30d)</span><b>{t.diagram_saved || 0}</b></div>
        <div className="kpi"><span>AI documents (30d)</span><b>{t.ai_doc_generated || 0}</b></div>
        <div className="kpi"><span>Assistant questions (30d)</span><b>{t.chat_message || 0}</b></div>
      </div>

      <div className="dash-grid">
        <section className="card">
          <h3>Start a new diagram</h3>
          <div className="quick-types">
            {Object.values(DIAGRAM_TYPES).map((dt) => {
              const I = TYPE_ICONS[dt.id];
              return (
                <button key={dt.id} className="quick-type" onClick={() => newDiagram(dt.id, undefined, user.preferences) && navigate('/editor')}>
                  <I size={22} /><b>{dt.name}</b><span>{dt.description}</span>
                </button>
              );
            })}
          </div>
          <h4 className="mt">Or start from a template</h4>
          <div className="tpl-mini">
            {TEMPLATES.filter((x) => !x.blank).slice(0, 4).map((tp) => (
              <button key={tp.id} onClick={() => applyTemplate(tp, user.preferences) && navigate('/editor')}>
                <b>{tp.name}</b><span>{DIAGRAM_TYPES[tp.type].name}</span>
              </button>
            ))}
            <button className="link" onClick={() => navigate('/templates')}>All templates <ArrowRight size={14} /></button>
          </div>
        </section>

        <section className="card">
          <h3>Continue working</h3>
          {draft.n > 0 ? (
            <button className="draft-card" onClick={() => navigate('/editor')}>
              <PenTool size={20} />
              <div><b>{draft.name}</b><span>{DIAGRAM_TYPES[draft.type]?.name} · {draft.n} elements {draft.dirty ? '· unsaved changes' : ''}</span></div>
              <ArrowRight size={16} />
            </button>
          ) : <p className="muted">No diagram open in this browser.</p>}

          <h4 className="mt"><Clock size={15} /> Recent files on this PC</h4>
          {recent.length ? (
            <ul className="recent-list">
              {recent.map((r) => (
                <li key={r.key}>
                  <button className="recent-open" onClick={() => openDiagram(r).then((ok) => ok && navigate('/editor'))}>
                    <b>{r.name || r.fileName}</b>
                    <span>{r.fileName} · {DIAGRAM_TYPES[r.type]?.name || ''} · {r.elements} elements · {new Date(r.savedAt).toLocaleDateString()}</span>
                  </button>
                  <button className="icon-btn sm" title="Remove from list" onClick={() => { forgetRecent(r.key); setRecent(getRecent()); }}><X size={14} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="muted small">Files you save or open will appear here. {!('showOpenFilePicker' in window) && 'Tip: Chrome or Edge can reopen recent files directly.'}</p>}
        </section>

        <section className="card">
          <h3>Shortcuts</h3>
          <div className="shortcut-list">
            <button onClick={() => navigate('/documentation')}><FileText size={18} /><div><b>Document a design</b><span>Generate structured or AI documentation</span></div></button>
            <button onClick={openChat}><Bot size={18} /><div><b>Ask the AI assistant</b><span>SAP, cloud and design questions</span></div></button>
            <button onClick={() => navigate('/statistics')}><Activity size={18} /><div><b>See your usage</b><span>{stats ? `${stats.allTime?.login || 0} sign-ins in total` : 'Activity over time'}</span></div></button>
          </div>
        </section>
      </div>
    </div>
  );
}
