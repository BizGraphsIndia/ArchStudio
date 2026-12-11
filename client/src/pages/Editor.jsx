import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ReactFlow, ReactFlowProvider, Background, BackgroundVariant, Controls, MiniMap, ConnectionMode, useReactFlow, getViewportForBounds,
} from '@xyflow/react';
import { toPng, toSvg } from 'html-to-image';
import {
  FilePlus2, FolderOpen, Save, SaveAll, Undo2, Redo2, Trash2, Copy, Grid3x3, Magnet, Maximize, Download, FileText,
  ChevronDown, Image as ImageIcon, FileCode2, FileJson, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Shapes, SlidersHorizontal,
} from 'lucide-react';
import '@xyflow/react/dist/style.css';
import { useDiagram } from '../lib/store.js';
import { nodeTypes } from '../components/nodes.jsx';
import { edgeTypes } from '../components/FlowEdge.jsx';
import Palette, { DND_MIME } from '../components/Palette.jsx';
import PropertiesPanel from '../components/PropertiesPanel.jsx';
import PanelRail from '../components/PanelRail.jsx';
import NewDiagramDialog from '../components/NewDiagramDialog.jsx';
import { saveDiagram, openDiagram } from '../lib/actions.js';
import { saveLocalFile, safeFileName, dataUrlToBlob } from '../lib/fileio.js';
import { DIAGRAM_TYPES, getElement } from '../catalog/catalog.js';
import { track } from '../lib/api.js';
import { toast } from '../components/Toast.jsx';

const BG = { dots: BackgroundVariant.Dots, lines: BackgroundVariant.Lines, cross: BackgroundVariant.Cross };

function useOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
}

/** Render the whole diagram to an image (PNG data URL or SVG data URL). */
export async function renderDiagramImage(rf, format = 'png', pixelRatio = 2) {
  const nodes = rf.getNodes();
  if (!nodes.length) throw new Error('The diagram is empty.');
  const b = rf.getNodesBounds(nodes);
  const pad = 40;
  const w = Math.min(Math.max(b.width + pad * 2, 400), 6000);
  const h = Math.min(Math.max(b.height + pad * 2, 300), 6000);
  const vp = getViewportForBounds(b, w, h, 0.1, 2, 0.04);
  const el = document.querySelector('.react-flow__viewport');
  const opts = {
    backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim() || '#ffffff',
    width: w, height: h, pixelRatio,
    style: { width: `${w}px`, height: `${h}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
    filter: (n) => !(n.classList && (n.classList.contains('react-flow__resize-control') || n.classList.contains('af-mind-add') || n.classList.contains('react-flow__handle'))),
  };
  return format === 'svg' ? toSvg(el, opts) : toPng(el, opts);
}

function Toolbar({ leftOpen, setLeftOpen, rightOpen, setRightOpen, onNew }) {
  const rf = useReactFlow();
  const navigate = useNavigate();
  const { meta, settings, setMeta, setSettings, undo, redo, past, future, deleteSelected, duplicateSelected, dirty, fileName, setSnapshotImage } = useDiagram();
  const [exportOpen, setExportOpen] = useState(false);
  const exRef = useRef(null);
  useOutside(exRef, useCallback(() => setExportOpen(false), []));

  const doExport = async (fmt) => {
    setExportOpen(false);
    const s = useDiagram.getState();
    try {
      const base = safeFileName(s.meta.name);
      if (fmt === 'json') {
        await saveLocalFile(JSON.stringify(s.serialize(), null, 2), `${base}.archflow.json`, 'application/json');
      } else {
        const url = await renderDiagramImage(rf, fmt);
        await saveLocalFile(await dataUrlToBlob(url), `${base}.${fmt}`, fmt === 'svg' ? 'image/svg+xml' : 'image/png');
      }
      track('diagram_exported', { diagramType: s.meta.type, elementCount: s.nodes.length, meta: { format: fmt } });
    } catch (e) { toast(e.message, 'error'); }
  };

  const goDocument = async () => {
    try {
      if (rf.getNodes().length) setSnapshotImage(await renderDiagramImage(rf, 'png', 1.5));
    } catch { /* snapshot optional */ }
    navigate('/documentation');
  };

  return (
    <div className="editor-toolbar">
      <div className="tb-group">
        <button className="icon-btn" title={leftOpen ? 'Hide element palette (Ctrl+[)' : 'Show element palette (Ctrl+[)'} onClick={() => setLeftOpen(!leftOpen)}>
          {leftOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>
        <input className="tb-name" value={meta.name} onChange={(e) => setMeta({ name: e.target.value })} title="Diagram name" />
        <span className="tb-type">{DIAGRAM_TYPES[meta.type]?.name}</span>
        <span className={`tb-saved${dirty ? ' dirty' : ''}`} title={fileName ? `File: ${fileName}` : 'Not saved to a file yet'}>
          {dirty ? 'Unsaved changes' : fileName ? 'Saved locally' : 'Draft'}
        </span>
      </div>
      <div className="tb-group">
        <button className="icon-btn" title="New diagram" onClick={onNew}><FilePlus2 size={16} /></button>
        <button className="icon-btn" title="Open from PC (Ctrl+O)" onClick={() => openDiagram().then((ok) => ok && setTimeout(() => rf.fitView({ padding: 0.2, maxZoom: 1 }), 50))}><FolderOpen size={16} /></button>
        <button className="icon-btn" title="Save to PC (Ctrl+S)" onClick={() => saveDiagram(false)}><Save size={16} /></button>
        <button className="icon-btn" title="Save as… (Ctrl+Shift+S)" onClick={() => saveDiagram(true)}><SaveAll size={16} /></button>
        <span className="tb-sep" />
        <button className="icon-btn" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={undo}><Undo2 size={16} /></button>
        <button className="icon-btn" title="Redo (Ctrl+Y)" disabled={!future.length} onClick={redo}><Redo2 size={16} /></button>
        <button className="icon-btn" title="Duplicate (Ctrl+D)" onClick={duplicateSelected}><Copy size={16} /></button>
        <button className="icon-btn" title="Delete (Del)" onClick={deleteSelected}><Trash2 size={16} /></button>
        <span className="tb-sep" />
        <button className={`icon-btn${settings.showGrid ? ' on' : ''}`} title="Show / hide grid" onClick={() => setSettings({ showGrid: !settings.showGrid })}><Grid3x3 size={16} /></button>
        <label className="tb-grid" title="Grid size (px)">
          <span>Grid</span>
          <select value={settings.gridSize} onChange={(e) => setSettings({ gridSize: Number(e.target.value) })}>
            {[5, 10, 15, 20, 25, 30, 40, 50, 75, 100].map((g) => <option key={g} value={g}>{g}px</option>)}
            {![5, 10, 15, 20, 25, 30, 40, 50, 75, 100].includes(settings.gridSize) && <option value={settings.gridSize}>{settings.gridSize}px</option>}
          </select>
        </label>
        <button className={`icon-btn${settings.snapToGrid ? ' on' : ''}`} title="Snap to grid" onClick={() => setSettings({ snapToGrid: !settings.snapToGrid })}><Magnet size={16} /></button>
        <button className="icon-btn" title="Fit diagram to screen" onClick={() => rf.fitView({ padding: 0.2, duration: 300, maxZoom: 1 })}><Maximize size={16} /></button>
        <span className="tb-sep" />
        <div className="dropdown" ref={exRef}>
          <button className="btn ghost sm" onClick={() => setExportOpen(!exportOpen)}><Download size={16} /> Export <ChevronDown size={14} /></button>
          {exportOpen && (
            <div className="dropdown-menu">
              <button onClick={() => doExport('png')}><ImageIcon size={15} /> PNG image</button>
              <button onClick={() => doExport('svg')}><FileCode2 size={15} /> SVG vector</button>
              <button onClick={() => doExport('json')}><FileJson size={15} /> Diagram file (.json)</button>
            </div>
          )}
        </div>
        <button className="btn primary sm" onClick={goDocument}><FileText size={16} /> Document</button>
        <button className="icon-btn" title={rightOpen ? 'Hide properties (Ctrl+])' : 'Show properties (Ctrl+])'} onClick={() => setRightOpen(!rightOpen)}>
          {rightOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
        </button>
      </div>
    </div>
  );
}

function Canvas() {
  const rf = useReactFlow();
  const wrapper = useRef(null);
  const groupDrag = useRef(null);
  const { nodes, edges, settings, meta, onNodesChange, onEdgesChange, onConnect, addNode, commit, setNodes } = useDiagram();
  const g = settings.gridSize || 20;

  const snap = (p) => (settings.snapToGrid ? { x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g } : p);

  const onDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData(DND_MIME);
    if (!type) return;
    const p = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const el = getElement(type);
    const offset = el.kind === 'group' ? { x: 0, y: 0 } : { x: -40, y: -25 };
    addNode(type, snap({ x: p.x + offset.x, y: p.y + offset.y }));
  };

  // Moving a container moves everything that sits inside it
  const onNodeDragStart = (_, node) => {
    commit();
    if (node.type !== 'group') { groupDrag.current = null; return; }
    const gw = node.width || node.measured?.width || 0, gh = node.height || node.measured?.height || 0;
    const inside = useDiagram.getState().nodes.filter((n) => {
      if (n.id === node.id || n.selected) return false;
      const w = n.measured?.width || n.width || 0, h = n.measured?.height || n.height || 0;
      return n.position.x >= node.position.x && n.position.y >= node.position.y && n.position.x + w <= node.position.x + gw && n.position.y + h <= node.position.y + gh;
    });
    groupDrag.current = { start: { ...node.position }, kids: Object.fromEntries(inside.map((n) => [n.id, { ...n.position }])) };
  };
  const onNodeDrag = (_, node) => {
    const gd = groupDrag.current;
    if (!gd || node.type !== 'group') return;
    const dx = node.position.x - gd.start.x, dy = node.position.y - gd.start.y;
    setNodes(useDiagram.getState().nodes.map((n) => (gd.kids[n.id] ? { ...n, position: { x: gd.kids[n.id].x + dx, y: gd.kids[n.id].y + dy } } : n)));
  };

  return (
    <div className="canvas-wrap" ref={wrapper} onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} onDrop={onDrop}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStart={onNodeDragStart}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={() => { groupDrag.current = null; }}
        onNodeDoubleClick={() => useDiagram.getState().requestLabelFocus()}
        connectionMode={ConnectionMode.Loose}
        snapToGrid={settings.snapToGrid}
        snapGrid={[g, g]}
        deleteKeyCode={['Delete', 'Backspace']}
        multiSelectionKeyCode={['Shift', 'Control', 'Meta']}
        selectionKeyCode="Shift"
        connectionRadius={30}
        minZoom={0.1}
        maxZoom={3}
        defaultViewport={{ x: 40, y: 40, zoom: 1 }}
        onInit={(inst) => { if (useDiagram.getState().nodes.length) inst.fitView({ padding: 0.2, maxZoom: 1 }); }}
        defaultEdgeOptions={{ type: 'flow' }}
        proOptions={{ hideAttribution: true }}
        elevateEdgesOnSelect
      >
        {settings.showGrid && (
          <Background
            id="grid"
            variant={BG[settings.gridStyle] || BackgroundVariant.Dots}
            gap={g}
            size={settings.gridStyle === 'dots' ? 2 : settings.gridStyle === 'cross' ? 6 : 1}
            color={settings.gridStyle === 'lines' ? 'var(--grid)' : 'var(--grid-dot)'}
          />
        )}
        {settings.showGrid && settings.gridStyle === 'lines' && g < 40 && (
          <Background id="grid-major" variant={BackgroundVariant.Lines} gap={g * 5} size={1} color="var(--grid-major)" />
        )}
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap pannable zoomable position="bottom-right" nodeColor={(n) => getElement(n.data?.elementType).color} nodeStrokeWidth={2} maskColor="var(--minimap-mask)" />
      </ReactFlow>
      {!nodes.length && (
        <div className="canvas-empty">
          <b>Start your {DIAGRAM_TYPES[meta.type]?.name.toLowerCase()}</b>
          <span>Drag elements from the left palette onto the grid, then connect them by dragging from one element's edge dot to another.</span>
        </div>
      )}
    </div>
  );
}

function EditorInner() {
  const [leftOpen, setLeftOpenRaw] = useState(() => localStorage.getItem('archflow.palette') !== '0');
  const [rightOpen, setRightOpenRaw] = useState(() => localStorage.getItem('archflow.props') !== '0');
  const setLeftOpen = (v) => { setLeftOpenRaw(v); localStorage.setItem('archflow.palette', v ? '1' : '0'); };
  const setRightOpen = (v) => { setRightOpenRaw(v); localStorage.setItem('archflow.props', v ? '1' : '0'); };
  const leftOpenRef = useRef(leftOpen); leftOpenRef.current = leftOpen;
  const rightOpenRef = useRef(rightOpen); rightOpenRef.current = rightOpen;
  const selCount = useDiagram((s) => s.nodes.filter((n) => n.selected).length + s.edges.filter((e) => e.selected).length);
  const [showNew, setShowNew] = useState(false);
  const rf = useReactFlow();
  const meta = useDiagram((s) => s.meta);
  const addNode = useDiagram((s) => s.addNode);

  const addAtCenter = (type) => {
    const box = document.querySelector('.canvas-wrap')?.getBoundingClientRect();
    const p = rf.screenToFlowPosition({ x: (box?.left || 0) + (box?.width || 800) / 2, y: (box?.top || 0) + (box?.height || 600) / 2 });
    const g = useDiagram.getState().settings.gridSize;
    const jitter = (useDiagram.getState().nodes.length % 5) * g;
    addNode(type, { x: Math.round((p.x - 80 + jitter) / g) * g, y: Math.round((p.y - 30 + jitter) / g) * g });
  };

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
      const mod = e.ctrlKey || e.metaKey;
      const s = useDiagram.getState();
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveDiagram(e.shiftKey); return; }
      if (mod && e.key.toLowerCase() === 'o') { e.preventDefault(); openDiagram(); return; }
      if (typing) return;
      if (mod && e.key === '[') { e.preventDefault(); setLeftOpen(!leftOpenRef.current); return; }
      if (mod && e.key === ']') { e.preventDefault(); setRightOpen(!rightOpenRef.current); return; }
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); s.undo(); }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); s.redo(); }
      else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); s.duplicateSelected(); }
      else if (e.key === 'Tab') {
        const sel = s.nodes.filter((n) => n.selected);
        if (sel.length === 1 && sel[0].type === 'mind') { e.preventDefault(); s.addMindChild(sel[0].id); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="editor">
      <Toolbar leftOpen={leftOpen} setLeftOpen={setLeftOpen} rightOpen={rightOpen} setRightOpen={setRightOpen} onNew={() => setShowNew(true)} />
      <div className="editor-body">
        {leftOpen
          ? <Palette diagramType={meta.type} onAdd={addAtCenter} onCollapse={() => setLeftOpen(false)} />
          : <PanelRail side="left" label="Elements" icon={Shapes} onExpand={() => setLeftOpen(true)} />}
        <Canvas />
        {rightOpen
          ? <PropertiesPanel onCollapse={() => setRightOpen(false)} />
          : <PanelRail side="right" label="Properties" icon={SlidersHorizontal} badge={selCount || null} onExpand={() => setRightOpen(true)} />}
      </div>
      {showNew && <NewDiagramDialog onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); setTimeout(() => { if (useDiagram.getState().nodes.length) rf.fitView({ padding: 0.3, maxZoom: 1 }); else rf.setViewport({ x: 40, y: 40, zoom: 1 }); }, 50); }} />}
    </div>
  );
}

export default function Editor() {
  return (
    <ReactFlowProvider>
      <EditorInner />
    </ReactFlowProvider>
  );
}
