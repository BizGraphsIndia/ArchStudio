import { useMemo, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { ALL_CATEGORIES, DIAGRAM_TYPES } from '../catalog/catalog.js';
import TechIcon from './TechIcon.jsx';
import { PanelHeader } from './PanelRail.jsx';

export const DND_MIME = 'application/archflow-element';

export default function Palette({ diagramType, onAdd, onCollapse }) {
  const [q, setQ] = useState('');
  // all groups start collapsed; the groups most relevant to the diagram type are listed first
  const [open, setOpen] = useState(() => new Set());

  // order categories: those relevant for this diagram type first
  const cats = useMemo(() => {
    const pref = DIAGRAM_TYPES[diagramType]?.open || [];
    return [...ALL_CATEGORIES].sort((a, b) => {
      const ia = pref.indexOf(a.id), ib = pref.indexOf(b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }, [diagramType]);

  const term = q.trim().toLowerCase();
  const filtered = cats
    .map((c) => ({
      ...c,
      shown: term
        ? c.elements.filter((e) => `${e.label} ${e.code} ${e.description} ${c.name}`.toLowerCase().includes(term))
        : c.elements,
    }))
    .filter((c) => c.shown.length);

  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <aside className="palette">
      <PanelHeader side="left" title="Elements" onCollapse={onCollapse} />
      <div className="palette-search">
        <Search size={15} />
        <input placeholder="Search elements…" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="icon-btn sm" onClick={() => setQ('')}><X size={14} /></button>}
      </div>
      <div className="palette-hint">Drag onto the canvas or click to add</div>
      <div className="palette-scroll">
        {filtered.map((c) => {
          const isOpen = term || open.has(c.id);
          return (
            <div key={c.id} className="palette-cat">
              <button className="palette-cat-head" onClick={() => toggle(c.id)}>
                <ChevronRight size={14} className={isOpen ? 'rot90' : ''} />
                <span className="palette-cat-dot" style={{ background: c.color }} />
                <span className="palette-cat-name">{c.name}</span>
                <span className="palette-cat-count">{c.shown.length}</span>
              </button>
              {isOpen && (
                <div className="palette-grid">
                  {c.shown.map((el) => (
                    <div
                      key={el.type}
                      className="palette-item"
                      draggable
                      title={`${el.label}\n${el.description}`}
                      onDragStart={(e) => {
                        e.dataTransfer.setData(DND_MIME, el.type);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={() => onAdd(el.type)}
                    >
                      <TechIcon element={el} size={24} />
                      <span>{el.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {!filtered.length && <div className="empty-hint">No element matches “{q}”.</div>}
      </div>
    </aside>
  );
}
