import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ALL_CATEGORIES, EDGE_FIELDS } from '../catalog/catalog.js';
import TechIcon from '../components/TechIcon.jsx';
import { useDiagram } from '../lib/store.js';

export default function Library() {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const navigate = useNavigate();
  const addNode = useDiagram((s) => s.addNode);
  const term = q.trim().toLowerCase();
  const total = ALL_CATEGORIES.reduce((a, c) => a + c.elements.length, 0);

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Element Library</h1><p className="muted">{total} elements across {ALL_CATEGORIES.length} groups. Click an element to see the properties you can define for it.</p></div>
        <div className="search-box"><Search size={16} /><input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <div className="lib-layout">
        <div>
          {ALL_CATEGORIES.map((c) => {
            const els = c.elements.filter((e) => !term || `${e.label} ${e.code} ${e.description} ${c.name}`.toLowerCase().includes(term));
            if (!els.length) return null;
            return (
              <section key={c.id} className="lib-cat">
                <h3><span className="palette-cat-dot" style={{ background: c.color }} /> {c.name}</h3>
                <div className="lib-grid">
                  {els.map((el) => (
                    <button key={el.type} className={`lib-item${sel?.type === el.type ? ' on' : ''}`} onClick={() => setSel(el)}>
                      <TechIcon element={el} size={44} />
                      <b>{el.label}</b>
                      <span>{el.description}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <aside className="lib-detail card">
          {sel ? (
            <>
              <div className="pp-head"><TechIcon element={sel} size={56} /><div><div className="pp-head-title">{sel.label}</div><div className="pp-head-sub">{sel.categoryName}</div></div></div>
              <p>{sel.description}</p>
              <h4>Properties</h4>
              <ul className="prop-list">
                <li>Label, Description</li>
                {sel.kind === 'tech' && <li>Technical name, Owner / team, Environment, Lifecycle status</li>}
                {sel.fields.filter((f) => !['technicalName', 'owner', 'environment', 'status'].includes(f.k)).map((f) => (
                  <li key={f.k}>{f.l}{f.o ? <span className="muted"> ({f.o.slice(0, 4).join(', ')}{f.o.length > 4 ? '…' : ''})</span> : ''}</li>
                ))}
                <li>Unlimited custom properties</li>
              </ul>
              <button className="btn primary" onClick={() => { addNode(sel.type, { x: 100, y: 100 }); navigate('/editor'); }}>Add to current diagram</button>
            </>
          ) : (
            <>
              <h4>Arrows / connections</h4>
              <p className="muted small">Every arrow can carry a label, a description and these properties:</p>
              <ul className="prop-list">{EDGE_FIELDS.map((f) => <li key={f.k}>{f.l}</li>)}<li>Custom properties</li><li>Style: path, line, arrowheads, colour, width, animation</li></ul>
              <p className="muted small">The icons are original ArchFlow artwork: they identify each platform by colour, symbol and code and are not vendor logos.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
