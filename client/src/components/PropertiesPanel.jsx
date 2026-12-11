import { useEffect, useRef, useState } from 'react';
import {
  Trash2, Plus, ArrowLeftRight, Copy, ChevronDown, BringToFront, SendToBack, GitBranchPlus,
  AlignStartVertical, AlignCenterVertical, AlignEndVertical, AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal,
  AlignHorizontalSpaceAround, AlignVerticalSpaceAround, Info, Spline,
} from 'lucide-react';
import { useDiagram } from '../lib/store.js';
import { getElement, EDGE_FIELDS, COMMON_FIELDS, DIAGRAM_TYPES } from '../catalog/catalog.js';
import TechIcon from './TechIcon.jsx';
import { PanelHeader } from './PanelRail.jsx';

const SWATCHES = ['#ffffff', '#f8fafc', '#e2e8f0', '#64748b', '#0f172a', '#dbeafe', '#2563eb', '#dcfce7', '#16a34a', '#fef9c3', '#ca8a04', '#fee2e2', '#dc2626', '#f3e8ff', '#7c3aed', '#fce7f3', '#db2777', '#ffedd5', '#ea580c', '#ccfbf1', '#0d9488'];

function Section({ title, children, defaultOpen = true, right }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="pp-section">
      <button className="pp-section-head" onClick={() => setOpen(!open)}>
        <ChevronDown size={14} className={open ? '' : 'rot-90'} />
        <span>{title}</span>
        {right}
      </button>
      {open && <div className="pp-section-body">{children}</div>}
    </div>
  );
}

export function Field({ field, value, onChange }) {
  const id = `f_${field.k}`;
  if (field.t === 'bool') {
    return (
      <label className="pp-check">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span>{field.l}</span>
      </label>
    );
  }
  return (
    <div className="pp-field">
      <label htmlFor={id}>{field.l}</label>
      {field.t === 'select' ? (
        <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {field.o.map((o) => <option key={o} value={o}>{o}</option>)}
          {value && !field.o.includes(value) && <option value={value}>{value}</option>}
        </select>
      ) : field.t === 'textarea' ? (
        <textarea id={id} rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type={field.t === 'number' ? 'number' : 'text'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function ColorRow({ label, value, onChange, allowClear = true }) {
  return (
    <div className="pp-field">
      <label>{label}</label>
      <div className="pp-color-row">
        <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} />
        <div className="pp-swatches">
          {SWATCHES.map((c) => (
            <button key={c} className={`pp-swatch${value === c ? ' on' : ''}`} style={{ background: c }} onClick={() => onChange(c)} title={c} />
          ))}
        </div>
        {allowClear && value && <button className="link-btn" onClick={() => onChange(undefined)}>Reset</button>}
      </div>
    </div>
  );
}

function CustomProps({ list = [], onChange }) {
  const set = (i, patch) => onChange(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="pp-custom">
      {list.map((c, i) => (
        <div key={i} className="pp-kv">
          <input placeholder="Property" value={c.key} onChange={(e) => set(i, { key: e.target.value })} />
          <input placeholder="Value" value={c.value} onChange={(e) => set(i, { value: e.target.value })} />
          <button className="icon-btn sm" title="Remove" onClick={() => onChange(list.filter((_, j) => j !== i))}><Trash2 size={13} /></button>
        </div>
      ))}
      <button className="btn ghost sm" onClick={() => onChange([...list, { key: '', value: '' }])}><Plus size={14} /> Add property</button>
    </div>
  );
}

function NodeProps({ node }) {
  const { updateNodeData, updateNode, deleteSelected, duplicateSelected, setZ, addMindChild, focusLabel } = useDiagram();
  const el = getElement(node.data.elementType);
  const d = node.data;
  const labelRef = useRef(null);
  const up = (patch, key) => updateNodeData(node.id, patch, key);
  const setProp = (k, v) => up({ props: { ...d.props, [k]: v } }, `p.${k}`);
  const setStyle = (k, v) => up({ style: { ...d.style, [k]: v } }, `s.${k}`);

  useEffect(() => { if (focusLabel && labelRef.current) { labelRef.current.focus(); labelRef.current.select(); } }, [focusLabel]);

  const typeFields = el.fields.filter((f) => !COMMON_FIELDS.some((c) => c.k === f.k));
  const commonFields = node.type === 'tech' ? COMMON_FIELDS : [];
  const resizable = ['tech', 'shape', 'mind', 'group', 'note'].includes(node.type);

  return (
    <>
      <div className="pp-head">
        <TechIcon element={el} size={40} />
        <div>
          <div className="pp-head-title">{el.label}</div>
          <div className="pp-head-sub">{el.categoryName}</div>
        </div>
      </div>
      <div className="pp-desc"><Info size={13} /> {el.description}</div>

      <Section title="General">
        <div className="pp-field">
          <label>Label</label>
          <input ref={labelRef} value={d.label} onChange={(e) => up({ label: e.target.value }, 'label')} />
        </div>
        <div className="pp-field">
          <label>Description</label>
          <textarea rows={4} value={d.description || ''} placeholder="What does this element do? Used for documentation & AI." onChange={(e) => up({ description: e.target.value }, 'desc')} />
        </div>
        {commonFields.map((f) => <Field key={f.k} field={f} value={d.props?.[f.k]} onChange={(v) => setProp(f.k, v)} />)}
      </Section>

      {typeFields.length > 0 && (
        <Section title={`${el.categoryName} properties`}>
          {typeFields.map((f) => <Field key={f.k} field={f} value={d.props?.[f.k]} onChange={(v) => setProp(f.k, v)} />)}
        </Section>
      )}

      <Section title="Custom properties" defaultOpen={(d.custom || []).length > 0}>
        <CustomProps list={d.custom} onChange={(custom) => up({ custom }, 'custom')} />
      </Section>

      <Section title="Style" defaultOpen={false}>
        <ColorRow label={node.type === 'tech' ? 'Card background' : 'Fill'} value={d.style?.fill} onChange={(v) => setStyle('fill', v)} />
        <ColorRow label="Border" value={d.style?.stroke} onChange={(v) => setStyle('stroke', v)} />
        <ColorRow label="Text" value={d.style?.text} onChange={(v) => setStyle('text', v)} />
        {node.type === 'tech' && <ColorRow label="Icon colour" value={d.style?.iconColor} onChange={(v) => setStyle('iconColor', v)} />}
        <div className="pp-field">
          <label>Font size</label>
          <input type="number" min={9} max={64} value={d.style?.fontSize || ''} placeholder="auto" onChange={(e) => setStyle('fontSize', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
        {node.type === 'text' && (
          <label className="pp-check"><input type="checkbox" checked={!!d.style?.bold} onChange={(e) => setStyle('bold', e.target.checked)} /> <span>Bold</span></label>
        )}
        {resizable && (
          <div className="pp-row2">
            <div className="pp-field"><label>Width</label><input type="number" value={Math.round(node.width || node.measured?.width || 0)} onChange={(e) => updateNode(node.id, { width: Math.max(40, Number(e.target.value)) }, 'w')} /></div>
            <div className="pp-field"><label>Height</label><input type="number" value={Math.round(node.height || node.measured?.height || 0)} onChange={(e) => updateNode(node.id, { height: Math.max(30, Number(e.target.value)) }, 'h')} /></div>
          </div>
        )}
        <div className="pp-row2">
          <div className="pp-field"><label>X</label><input type="number" value={Math.round(node.position.x)} onChange={(e) => updateNode(node.id, { position: { ...node.position, x: Number(e.target.value) } }, 'x')} /></div>
          <div className="pp-field"><label>Y</label><input type="number" value={Math.round(node.position.y)} onChange={(e) => updateNode(node.id, { position: { ...node.position, y: Number(e.target.value) } }, 'y')} /></div>
        </div>
      </Section>

      <div className="pp-actions">
        {node.type === 'mind' && <button className="btn sm" onClick={() => addMindChild(node.id)}><GitBranchPlus size={14} /> Add child</button>}
        <button className="btn ghost sm" onClick={duplicateSelected} title="Duplicate (Ctrl+D)"><Copy size={14} /> Duplicate</button>
        <button className="btn ghost sm" onClick={() => setZ(node.id, true)} title="Bring to front"><BringToFront size={14} /></button>
        <button className="btn ghost sm" onClick={() => setZ(node.id, false)} title="Send to back"><SendToBack size={14} /></button>
        <button className="btn danger sm" onClick={deleteSelected} title="Delete (Del)"><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
}

function EdgeProps({ edge }) {
  const { nodes, updateEdgeData, reverseEdge, deleteSelected } = useDiagram();
  const d = edge.data || {};
  const s = d.style || {};
  const src = nodes.find((n) => n.id === edge.source);
  const tgt = nodes.find((n) => n.id === edge.target);
  const up = (patch, key) => updateEdgeData(edge.id, patch, key);
  const setProp = (k, v) => up({ props: { ...d.props, [k]: v } }, `p.${k}`);
  const setStyle = (k, v) => up({ style: { ...s, [k]: v } }, `s.${k}`);

  return (
    <>
      <div className="pp-head">
        <div className="pp-edge-icon"><Spline size={22} /></div>
        <div>
          <div className="pp-head-title">Connection</div>
          <div className="pp-head-sub">{src?.data.label} → {tgt?.data.label}</div>
        </div>
      </div>

      <Section title="General">
        <div className="pp-field"><label>Label</label><input value={d.label || ''} placeholder="e.g. Delta load, Approved" onChange={(e) => up({ label: e.target.value }, 'label')} /></div>
        <div className="pp-field"><label>Description</label><textarea rows={4} value={d.description || ''} placeholder="What moves along this arrow, and why?" onChange={(e) => up({ description: e.target.value }, 'desc')} /></div>
      </Section>

      <Section title="Connection properties">
        {EDGE_FIELDS.map((f) => <Field key={f.k} field={f} value={d.props?.[f.k]} onChange={(v) => setProp(f.k, v)} />)}
      </Section>

      <Section title="Custom properties" defaultOpen={(d.custom || []).length > 0}>
        <CustomProps list={d.custom} onChange={(custom) => up({ custom }, 'custom')} />
      </Section>

      <Section title="Arrow style">
        <div className="pp-row2">
          <div className="pp-field">
            <label>Path</label>
            <select value={s.path || 'smoothstep'} onChange={(e) => setStyle('path', e.target.value)}>
              <option value="smoothstep">Orthogonal (rounded)</option><option value="step">Orthogonal (sharp)</option>
              <option value="bezier">Curved</option><option value="straight">Straight</option>
            </select>
          </div>
          <div className="pp-field">
            <label>Line</label>
            <select value={s.line || 'solid'} onChange={(e) => setStyle('line', e.target.value)}>
              <option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option><option value="longdash">Long dash</option>
            </select>
          </div>
        </div>
        <div className="pp-row2">
          <div className="pp-field">
            <label>Arrow start</label>
            <select value={s.markerStart || 'none'} onChange={(e) => setStyle('markerStart', e.target.value)}>
              <option value="none">None</option><option value="arrowclosed">Filled arrow</option><option value="arrow">Open arrow</option>
            </select>
          </div>
          <div className="pp-field">
            <label>Arrow end</label>
            <select value={s.markerEnd || 'arrowclosed'} onChange={(e) => setStyle('markerEnd', e.target.value)}>
              <option value="none">None</option><option value="arrowclosed">Filled arrow</option><option value="arrow">Open arrow</option>
            </select>
          </div>
        </div>
        <div className="pp-field">
          <label>Width: {s.width || 2}px</label>
          <input type="range" min={1} max={8} value={s.width || 2} onChange={(e) => setStyle('width', Number(e.target.value))} />
        </div>
        <ColorRow label="Colour" value={s.color} allowClear={false} onChange={(v) => setStyle('color', v)} />
        <label className="pp-check"><input type="checkbox" checked={!!s.animated} onChange={(e) => setStyle('animated', e.target.checked)} /> <span>Animated (shows flow direction)</span></label>
        <label className="pp-check"><input type="checkbox" checked={s.showMeta !== false} onChange={(e) => setStyle('showMeta', e.target.checked)} /> <span>Show mode / protocol on label</span></label>
      </Section>

      <div className="pp-actions">
        <button className="btn ghost sm" onClick={() => reverseEdge(edge.id)}><ArrowLeftRight size={14} /> Reverse</button>
        <button className="btn danger sm" onClick={deleteSelected}><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
}

function MultiProps({ nodes, edges }) {
  const { align, bulkStyle, deleteSelected, duplicateSelected } = useDiagram();
  const A = ({ m, icon: I, t }) => <button className="icon-btn" title={t} onClick={() => align(m)}><I size={16} /></button>;
  return (
    <>
      <div className="pp-head"><div><div className="pp-head-title">{nodes.length} elements, {edges.length} connections selected</div></div></div>
      {nodes.length > 1 && (
        <Section title="Align & distribute">
          <div className="pp-align">
            <A m="left" icon={AlignStartVertical} t="Align left" /><A m="center" icon={AlignCenterVertical} t="Align centre" /><A m="right" icon={AlignEndVertical} t="Align right" />
            <A m="top" icon={AlignStartHorizontal} t="Align top" /><A m="middle" icon={AlignCenterHorizontal} t="Align middle" /><A m="bottom" icon={AlignEndHorizontal} t="Align bottom" />
            <A m="hdist" icon={AlignHorizontalSpaceAround} t="Distribute horizontally" /><A m="vdist" icon={AlignVerticalSpaceAround} t="Distribute vertically" />
          </div>
        </Section>
      )}
      <Section title="Bulk style">
        <ColorRow label="Colour (fill for elements, line for arrows)" value={undefined} onChange={(v) => { bulkStyle(nodes.length ? { fill: v } : { color: v }); }} allowClear={false} />
      </Section>
      <div className="pp-actions">
        <button className="btn ghost sm" onClick={duplicateSelected}><Copy size={14} /> Duplicate</button>
        <button className="btn danger sm" onClick={deleteSelected}><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
}

function DiagramProps() {
  const { meta, settings, setMeta, setSettings, nodes, edges } = useDiagram();
  return (
    <>
      <div className="pp-head"><div><div className="pp-head-title">Diagram</div><div className="pp-head-sub">Click an element or arrow to edit its properties</div></div></div>
      <Section title="Diagram properties">
        <div className="pp-field"><label>Name</label><input value={meta.name} onChange={(e) => setMeta({ name: e.target.value })} /></div>
        <div className="pp-field">
          <label>Type</label>
          <select value={meta.type} onChange={(e) => setMeta({ type: e.target.value })}>
            {Object.values(DIAGRAM_TYPES).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="pp-field"><label>Description / purpose</label><textarea rows={4} value={meta.description} onChange={(e) => setMeta({ description: e.target.value })} /></div>
        <div className="pp-row2">
          <div className="pp-field"><label>Author</label><input value={meta.author} onChange={(e) => setMeta({ author: e.target.value })} /></div>
          <div className="pp-field"><label>Version</label><input value={meta.version} onChange={(e) => setMeta({ version: e.target.value })} /></div>
        </div>
        <div className="pp-field"><label>Tags</label><input value={meta.tags} placeholder="comma separated" onChange={(e) => setMeta({ tags: e.target.value })} /></div>
      </Section>
      <Section title="Canvas & grid">
        <div className="pp-field">
          <label>Grid size: {settings.gridSize}px</label>
          <input type="range" min={5} max={100} step={5} value={settings.gridSize} onChange={(e) => setSettings({ gridSize: Number(e.target.value) })} />
        </div>
        <div className="pp-row2">
          <div className="pp-field">
            <label>Grid style</label>
            <select value={settings.gridStyle} onChange={(e) => setSettings({ gridStyle: e.target.value })}>
              <option value="dots">Dots</option><option value="lines">Lines</option><option value="cross">Crosses</option>
            </select>
          </div>
          <div className="pp-field">
            <label>New arrows</label>
            <select value={settings.edgePath} onChange={(e) => setSettings({ edgePath: e.target.value })}>
              <option value="smoothstep">Orthogonal</option><option value="step">Sharp step</option><option value="bezier">Curved</option><option value="straight">Straight</option>
            </select>
          </div>
        </div>
        <label className="pp-check"><input type="checkbox" checked={settings.showGrid} onChange={(e) => setSettings({ showGrid: e.target.checked })} /> <span>Show grid</span></label>
        <label className="pp-check"><input type="checkbox" checked={settings.snapToGrid} onChange={(e) => setSettings({ snapToGrid: e.target.checked })} /> <span>Snap to grid</span></label>
      </Section>
      <Section title="Summary">
        <div className="pp-stats"><div><b>{nodes.length}</b><span>elements</span></div><div><b>{edges.length}</b><span>connections</span></div></div>
        <div className="pp-shortcuts">
          <div><kbd>Del</kbd> delete</div><div><kbd>Ctrl</kbd>+<kbd>Z</kbd>/<kbd>Y</kbd> undo/redo</div>
          <div><kbd>Ctrl</kbd>+<kbd>D</kbd> duplicate</div><div><kbd>Ctrl</kbd>+<kbd>S</kbd> save to PC</div>
          <div><kbd>Shift</kbd>+drag multi-select</div><div><kbd>Tab</kbd> add mind-map child</div>
        </div>
      </Section>
    </>
  );
}

export default function PropertiesPanel({ onCollapse }) {
  const nodes = useDiagram((s) => s.nodes);
  const edges = useDiagram((s) => s.edges);
  const selN = nodes.filter((n) => n.selected);
  const selE = edges.filter((e) => e.selected);
  let body;
  if (selN.length + selE.length > 1) body = <MultiProps nodes={selN} edges={selE} />;
  else if (selN.length === 1) body = <NodeProps key={selN[0].id} node={selN[0]} />;
  else if (selE.length === 1) body = <EdgeProps key={selE[0].id} edge={selE[0]} />;
  else body = <DiagramProps />;
  return (
    <aside className="props-panel">
      <PanelHeader side="right" title="Properties" onCollapse={onCollapse} />
      <div className="props-scroll">{body}</div>
    </aside>
  );
}
