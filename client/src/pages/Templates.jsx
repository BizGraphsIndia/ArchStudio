import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TEMPLATES } from '../lib/templates.js';
import { applyTemplate } from '../lib/actions.js';
import { DIAGRAM_TYPES, getElement } from '../catalog/catalog.js';
import { useAuth } from '../lib/auth.jsx';
import TechIcon from '../components/TechIcon.jsx';
import { TYPE_ICONS } from '../components/NewDiagramDialog.jsx';

function Preview({ tpl }) {
  const data = useMemo(() => (tpl.build ? tpl.build() : null), [tpl]);
  if (!data || !data.nodes.length) {
    const I = TYPE_ICONS[tpl.type];
    return <div className="tpl-preview empty"><I size={40} /></div>;
  }
  const xs = data.nodes.map((n) => n.position.x), ys = data.nodes.map((n) => n.position.y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const maxX = Math.max(...data.nodes.map((n) => n.position.x + (n.width || 180)));
  const maxY = Math.max(...data.nodes.map((n) => n.position.y + (n.height || 60)));
  const vb = `${minX - 20} ${minY - 20} ${maxX - minX + 40} ${maxY - minY + 40}`;
  const c = (n) => ({ x: n.position.x + (n.width || 180) / 2, y: n.position.y + (n.height || 56) / 2 });
  const byId = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
  return (
    <svg className="tpl-preview" viewBox={vb} preserveAspectRatio="xMidYMid meet">
      {data.nodes.filter((n) => n.type === 'group').map((n) => (
        <rect key={n.id} x={n.position.x} y={n.position.y} width={n.width} height={n.height} rx={10} fill="none" stroke={n.data.style?.stroke || '#94a3b8'} strokeDasharray="10 6" strokeWidth={3} />
      ))}
      {data.edges.map((e) => byId[e.source] && byId[e.target] && (
        <line key={e.id} x1={c(byId[e.source]).x} y1={c(byId[e.source]).y} x2={c(byId[e.target]).x} y2={c(byId[e.target]).y} stroke="#94a3b8" strokeWidth={3} />
      ))}
      {data.nodes.filter((n) => n.type !== 'group').map((n) => (
        <rect key={n.id} x={n.position.x} y={n.position.y} width={n.width || 180} height={n.height || 56} rx={10}
          fill={n.data.style?.fill || (n.type === 'tech' ? '#fff' : getElement(n.data.elementType).fill || '#fff')}
          stroke={getElement(n.data.elementType).color} strokeWidth={3} />
      ))}
    </svg>
  );
}

export default function Templates() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  const list = TEMPLATES.filter((t) => filter === 'all' || t.type === filter);
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Templates</h1><p className="muted">Start from a proven pattern and adapt it. The template opens as a new, unsaved diagram.</p></div>
      </div>
      <div className="chips">
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All</button>
        {Object.values(DIAGRAM_TYPES).map((t) => <button key={t.id} className={filter === t.id ? 'on' : ''} onClick={() => setFilter(t.id)}>{t.name}</button>)}
      </div>
      <div className="tpl-grid">
        {list.map((t) => {
          const data = t.build ? t.build() : null;
          const icons = data ? [...new Set(data.nodes.filter((n) => n.type === 'tech').map((n) => n.data.elementType))].slice(0, 6) : [];
          return (
            <div key={t.id} className="tpl-card" onClick={() => applyTemplate(t, user.preferences) && navigate('/editor')}>
              <Preview tpl={t} />
              <div className="tpl-body">
                <span className="tag">{DIAGRAM_TYPES[t.type].name}</span>
                <b>{t.name}</b>
                <p>{t.description}</p>
                <div className="tpl-icons">{icons.map((ty) => <TechIcon key={ty} element={getElement(ty)} size={24} showCode={false} />)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
