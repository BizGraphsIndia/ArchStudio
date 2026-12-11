import { useState } from 'react';
import { X, Workflow, GitFork, Network, Brain } from 'lucide-react';
import { DIAGRAM_TYPES } from '../catalog/catalog.js';
import { newDiagram } from '../lib/actions.js';
import { useAuth } from '../lib/auth.jsx';

export const TYPE_ICONS = { dataflow: Workflow, controlflow: GitFork, architecture: Network, mindmap: Brain };

export default function NewDiagramDialog({ onClose, onCreated }) {
  const { user } = useAuth();
  const [type, setType] = useState(user?.preferences?.defaultDiagramType || 'dataflow');
  const [name, setName] = useState('');
  const create = () => {
    if (newDiagram(type, name.trim() || undefined, user?.preferences)) onCreated?.();
  };
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>New diagram</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="type-grid">
          {Object.values(DIAGRAM_TYPES).map((t) => {
            const I = TYPE_ICONS[t.id];
            return (
              <button key={t.id} className={`type-card${type === t.id ? ' on' : ''}`} onClick={() => setType(t.id)}>
                <I size={26} />
                <b>{t.name}</b>
                <span>{t.description}</span>
              </button>
            );
          })}
        </div>
        <div className="pp-field">
          <label>Name</label>
          <input autoFocus value={name} placeholder={`New ${DIAGRAM_TYPES[type].name.toLowerCase()}`} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} />
        </div>
        <p className="muted small">The diagram is kept in this browser until you save it as a file on your PC. Nothing is uploaded.</p>
        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={create}>Create</button>
        </div>
      </div>
    </div>
  );
}
