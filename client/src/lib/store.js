import { create } from 'zustand';
import { MarkerType, NodeChangeset, EdgeChangeset } from '@xyflow/react';
import { getElement, DIAGRAM_TYPES } from '../catalog/catalog.js';

export const APP_ID = 'ArchFlow Studio';
export const FILE_VERSION = 1;
const DRAFT_KEY = 'archflow.draft';

export const uid = (p = 'n') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export const DEFAULT_SETTINGS = { gridSize: 20, showGrid: true, snapToGrid: true, gridStyle: 'dots', edgePath: 'smoothstep' };

const MIND_COLORS = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fbcfe8', '#ddd6fe', '#fed7aa'];

function defaultMeta(type = 'dataflow', name = 'Untitled diagram') {
  const now = new Date().toISOString();
  return { id: uid('d'), name, type, description: '', author: '', version: '1.0', tags: '', createdAt: now, updatedAt: now };
}

/** Default size and data for a new node of a catalogue type. */
export function makeNode(type, position, overrides = {}) {
  const el = getElement(type);
  const base = {
    id: uid('n'),
    type: el.kind,
    position,
    data: {
      elementType: type,
      label: overrides.label || el.label,
      description: '',
      props: {},
      custom: [],
      style: {},
    },
  };
  for (const fld of el.fields) if (fld.d !== undefined) base.data.props[fld.k] = fld.d;
  if (el.kind === 'tech') { base.width = 150; base.height = 40; }
  if (el.kind === 'shape') {
    const sq = ['diamond', 'circle'].includes(el.shape);
    base.width = sq ? 90 : 120;
    base.height = sq ? 90 : 50;
  }
  if (el.kind === 'group') { base.width = el.w; base.height = el.h; base.zIndex = -1; }
  if (el.kind === 'note') { base.width = el.w; base.height = el.h; }
  if (el.kind === 'text') base.data.style.fontSize = 14;
  return { ...base, ...overrides, data: { ...base.data, ...(overrides.data || {}) } };
}

/** Make the visual edge properties (markers, animation) follow edge.data.style. */
export function decorateEdge(edge) {
  const s = edge.data?.style || {};
  const color = s.color || '#64748b';
  const marker = (m) => (m === 'none' ? undefined : { type: m === 'arrow' ? MarkerType.Arrow : MarkerType.ArrowClosed, color, width: 18, height: 18 });
  return {
    ...edge,
    type: 'flow',
    animated: !!s.animated,
    markerEnd: marker(s.markerEnd || 'arrowclosed'),
    markerStart: marker(s.markerStart || 'none'),
  };
}

export function makeEdge(conn, diagramType, settings) {
  const dt = DIAGRAM_TYPES[diagramType] || DIAGRAM_TYPES.dataflow;
  const isMind = diagramType === 'mindmap';
  return decorateEdge({
    id: uid('e'),
    source: conn.source,
    target: conn.target,
    sourceHandle: conn.sourceHandle,
    targetHandle: conn.targetHandle,
    data: {
      label: '',
      description: '',
      props: { flowType: dt.flowType },
      custom: [],
      style: {
        path: settings?.edgePath || dt.edgePath,
        line: diagramType === 'controlflow' ? 'solid' : 'solid',
        color: isMind ? '#94a3b8' : '#64748b',
        width: isMind ? 3 : 2,
        animated: false,
        markerEnd: isMind ? 'none' : 'arrowclosed',
        markerStart: 'none',
      },
    },
  });
}

const snapshot = (s) => ({ nodes: s.nodes, edges: s.edges, meta: s.meta, settings: s.settings });

export const useDiagram = create((set, get) => ({
  meta: defaultMeta(),
  settings: { ...DEFAULT_SETTINGS },
  nodes: [],
  edges: [],
  documentation: '',
  snapshotImage: null,
  fileName: null,
  dirty: false,
  past: [],
  future: [],
  lastCommit: 0,
  focusLabel: 0,

  // ---------- history ----------
  commit(throttleKey) {
    const now = Date.now();
    const s = get();
    if (throttleKey && s.lastCommitKey === throttleKey && now - s.lastCommit < 1200) {
      set({ lastCommit: now });
      return;
    }
    set({ past: [...s.past.slice(-99), snapshot(s)], future: [], lastCommit: now, lastCommitKey: throttleKey || null, dirty: true });
  },
  undo() {
    const s = get();
    if (!s.past.length) return;
    const prev = s.past[s.past.length - 1];
    set({ ...prev, past: s.past.slice(0, -1), future: [snapshot(s), ...s.future].slice(0, 100), dirty: true, lastCommitKey: null });
  },
  redo() {
    const s = get();
    if (!s.future.length) return;
    const next = s.future[0];
    set({ ...next, future: s.future.slice(1), past: [...s.past, snapshot(s)], dirty: true, lastCommitKey: null });
  },

  // ---------- lifecycle ----------
  newDiagram(type = 'dataflow', name, settings) {
    const dt = DIAGRAM_TYPES[type] || DIAGRAM_TYPES.dataflow;
    set({
      meta: defaultMeta(type, name || `New ${dt.name.toLowerCase()}`),
      settings: { ...DEFAULT_SETTINGS, ...(settings || {}), edgePath: dt.edgePath },
      nodes: [], edges: [], documentation: '', snapshotImage: null,
      fileName: null, dirty: false, past: [], future: [],
    });
  },
  loadDiagram(file, fileName = null) {
    if (!file || !Array.isArray(file.nodes) || !Array.isArray(file.edges)) throw new Error('This file is not an ArchFlow diagram.');
    set({
      meta: { ...defaultMeta(), ...(file.meta || {}) },
      settings: { ...DEFAULT_SETTINGS, ...(file.settings || {}) },
      nodes: file.nodes.map((n) => ({ ...n, selected: false })),
      edges: file.edges.map((e) => decorateEdge({ ...e, selected: false })),
      documentation: file.documentation || '',
      snapshotImage: null,
      fileName, dirty: false, past: [], future: [],
    });
  },
  serialize() {
    const s = get();
    const clean = (o) => { const { selected, dragging, measured, resizing, ...rest } = o; return rest; };
    return {
      app: APP_ID,
      fileVersion: FILE_VERSION,
      meta: { ...s.meta, updatedAt: new Date().toISOString() },
      settings: s.settings,
      nodes: s.nodes.map(clean),
      edges: s.edges.map(clean),
      documentation: s.documentation,
    };
  },
  markSaved(fileName) {
    set((s) => ({ dirty: false, fileName: fileName || s.fileName, meta: { ...s.meta, updatedAt: new Date().toISOString() } }));
  },

  // ---------- React Flow handlers ----------
  onNodesChange(changes) {
    const list = changes.toArray ? changes.toArray() : changes;
    if (list.some((c) => c.type === 'remove')) get().commit();
    const s = get();
    const cs = changes instanceof NodeChangeset ? changes : new NodeChangeset(list);
    const nodes = cs.applyTo(s.nodes);
    const structural = list.some((c) => c.type === 'position' || c.type === 'remove' || (c.type === 'dimensions' && c.resizing));
    // removing nodes also removes their edges
    let edges = s.edges;
    const removed = list.filter((c) => c.type === 'remove').map((c) => c.id);
    if (removed.length) edges = edges.filter((e) => !removed.includes(e.source) && !removed.includes(e.target));
    set({ nodes, edges, ...(structural ? { dirty: true } : {}) });
  },
  onEdgesChange(changes) {
    const list = changes.toArray ? changes.toArray() : changes;
    if (list.some((c) => c.type === 'remove')) get().commit();
    const cs = changes instanceof EdgeChangeset ? changes : new EdgeChangeset(list);
    set((s) => ({ edges: cs.applyTo(s.edges), ...(list.some((c) => c.type === 'remove') ? { dirty: true } : {}) }));
  },
  onConnect(conn) {
    if (conn.source === conn.target) return;
    get().commit();
    set((s) => ({
      edges: [...s.edges.map((e) => ({ ...e, selected: false })), { ...makeEdge(conn, s.meta.type, s.settings), selected: true }],
      nodes: s.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)),
    }));
  },

  // ---------- element operations ----------
  addNode(type, position, overrides) {
    get().commit();
    const node = { ...makeNode(type, position, overrides), selected: true };
    if (node.type === 'mind' && !overrides?.data?.style?.fill) {
      const el = getElement(type);
      if (el.level === 1) node.data.style.fill = MIND_COLORS[get().nodes.filter((n) => n.data.elementType === 'mind_topic').length % MIND_COLORS.length];
    }
    set((s) => ({
      nodes: [...s.nodes.map((n) => ({ ...n, selected: false })), node],
      edges: s.edges.map((e) => (e.selected ? { ...e, selected: false } : e)),
    }));
    return node;
  },
  addMindChild(parentId) {
    const s = get();
    const parent = s.nodes.find((n) => n.id === parentId);
    if (!parent) return;
    const parentEl = getElement(parent.data.elementType);
    const level = Math.min((parentEl.level ?? 0) + 1, 3);
    const childType = ['mind_root', 'mind_topic', 'mind_subtopic', 'mind_idea'][level];
    const siblings = s.edges.filter((e) => e.source === parentId).length;
    const pw = parent.measured?.width || 160;
    const position = {
      x: parent.position.x + pw + 80,
      y: parent.position.y + (siblings % 2 === 0 ? 1 : -1) * Math.ceil(siblings / 2) * 70,
    };
    const fill = level === 1 ? MIND_COLORS[siblings % MIND_COLORS.length] : parent.data.style?.fill && level > 1 ? undefined : undefined;
    const node = get().addNode(childType, position, { data: { label: level === 1 ? 'Topic' : level === 2 ? 'Subtopic' : 'Idea', style: fill ? { fill } : {} } });
    const edge = makeEdge({ source: parentId, target: node.id, sourceHandle: 'r', targetHandle: 'l' }, 'mindmap', s.settings);
    set((st) => ({ edges: [...st.edges, edge], focusLabel: Date.now() }));
  },
  updateNodeData(id, patch, key) {
    get().commit(key ? `${id}:${key}` : undefined);
    set((s) => ({ nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)) }));
  },
  updateNode(id, patch, key) {
    get().commit(key ? `${id}:${key}` : undefined);
    set((s) => ({ nodes: s.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  },
  updateEdgeData(id, patch, key) {
    get().commit(key ? `${id}:${key}` : undefined);
    set((s) => ({ edges: s.edges.map((e) => (e.id === id ? decorateEdge({ ...e, data: { ...e.data, ...patch } }) : e)) }));
  },
  reverseEdge(id) {
    get().commit();
    const flip = { t: 'b', b: 't', l: 'r', r: 'l' };
    set((s) => ({
      edges: s.edges.map((e) => (e.id === id ? { ...e, source: e.target, target: e.source, sourceHandle: e.targetHandle, targetHandle: e.sourceHandle } : e)),
    }));
    void flip;
  },
  deleteSelected() {
    const s = get();
    const nodeIds = s.nodes.filter((n) => n.selected).map((n) => n.id);
    const edgeIds = s.edges.filter((e) => e.selected).map((e) => e.id);
    if (!nodeIds.length && !edgeIds.length) return;
    get().commit();
    set({
      nodes: s.nodes.filter((n) => !n.selected),
      edges: s.edges.filter((e) => !e.selected && !nodeIds.includes(e.source) && !nodeIds.includes(e.target)),
    });
  },
  duplicateSelected() {
    const s = get();
    const sel = s.nodes.filter((n) => n.selected);
    if (!sel.length) return;
    get().commit();
    const map = {};
    const g = s.settings.gridSize || 20;
    const copies = sel.map((n) => {
      const id = uid('n');
      map[n.id] = id;
      return { ...structuredClone({ ...n, measured: undefined }), id, selected: true, position: { x: n.position.x + g * 2, y: n.position.y + g * 2 } };
    });
    const edgeCopies = s.edges
      .filter((e) => map[e.source] && map[e.target])
      .map((e) => ({ ...structuredClone(e), id: uid('e'), source: map[e.source], target: map[e.target], selected: false }));
    set({ nodes: [...s.nodes.map((n) => ({ ...n, selected: false })), ...copies], edges: [...s.edges, ...edgeCopies] });
  },
  align(mode) {
    const s = get();
    const sel = s.nodes.filter((n) => n.selected);
    if (sel.length < 2) return;
    get().commit();
    const w = (n) => n.measured?.width || n.width || 0;
    const h = (n) => n.measured?.height || n.height || 0;
    const minX = Math.min(...sel.map((n) => n.position.x));
    const minY = Math.min(...sel.map((n) => n.position.y));
    const maxR = Math.max(...sel.map((n) => n.position.x + w(n)));
    const maxB = Math.max(...sel.map((n) => n.position.y + h(n)));
    const cx = (minX + maxR) / 2, cy = (minY + maxB) / 2;
    const sorted = (key) => [...sel].sort((a, b) => a.position[key] - b.position[key]);
    let pos = {};
    if (mode === 'left') sel.forEach((n) => (pos[n.id] = { x: minX, y: n.position.y }));
    if (mode === 'center') sel.forEach((n) => (pos[n.id] = { x: cx - w(n) / 2, y: n.position.y }));
    if (mode === 'right') sel.forEach((n) => (pos[n.id] = { x: maxR - w(n), y: n.position.y }));
    if (mode === 'top') sel.forEach((n) => (pos[n.id] = { x: n.position.x, y: minY }));
    if (mode === 'middle') sel.forEach((n) => (pos[n.id] = { x: n.position.x, y: cy - h(n) / 2 }));
    if (mode === 'bottom') sel.forEach((n) => (pos[n.id] = { x: n.position.x, y: maxB - h(n) }));
    if (mode === 'hdist') {
      const arr = sorted('x'); const total = arr.reduce((a, n) => a + w(n), 0);
      const gap = (maxR - minX - total) / (arr.length - 1); let x = minX;
      arr.forEach((n) => { pos[n.id] = { x, y: n.position.y }; x += w(n) + gap; });
    }
    if (mode === 'vdist') {
      const arr = sorted('y'); const total = arr.reduce((a, n) => a + h(n), 0);
      const gap = (maxB - minY - total) / (arr.length - 1); let y = minY;
      arr.forEach((n) => { pos[n.id] = { x: n.position.x, y }; y += h(n) + gap; });
    }
    set({ nodes: s.nodes.map((n) => (pos[n.id] ? { ...n, position: pos[n.id] } : n)) });
  },
  bulkStyle(patch) {
    get().commit();
    set((s) => ({
      nodes: s.nodes.map((n) => (n.selected ? { ...n, data: { ...n.data, style: { ...n.data.style, ...patch } } } : n)),
      edges: s.edges.map((e) => (e.selected ? decorateEdge({ ...e, data: { ...e.data, style: { ...e.data.style, ...patch } } }) : e)),
    }));
  },
  setZ(id, front) {
    get().commit();
    set((s) => {
      const zs = s.nodes.map((n) => n.zIndex || 0);
      const z = front ? Math.max(0, ...zs) + 1 : Math.min(0, ...zs) - 1;
      return { nodes: s.nodes.map((n) => (n.id === id ? { ...n, zIndex: z } : n)) };
    });
  },
  setNodes(nodes) { set({ nodes }); },
  setMeta(patch) { get().commit('meta'); set((s) => ({ meta: { ...s.meta, ...patch } })); },
  setSettings(patch) { set((s) => ({ settings: { ...s.settings, ...patch }, dirty: true })); },
  setDocumentation(md) { set({ documentation: md, dirty: true }); },
  setSnapshotImage(img) { set({ snapshotImage: img }); },
  requestLabelFocus() { set({ focusLabel: Date.now() }); },
  selectOnly(id) {
    set((s) => ({ nodes: s.nodes.map((n) => ({ ...n, selected: n.id === id })), edges: s.edges.map((e) => ({ ...e, selected: false })) }));
  },
}));

// ---------- local draft autosave (browser storage on this PC only) ----------
export function restoreDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    useDiagram.getState().loadDiagram(d.file, d.fileName);
    useDiagram.setState({ dirty: !!d.dirty });
    return true;
  } catch { return false; }
}

let draftTimer;
useDiagram.subscribe((s, prev) => {
  if (s.nodes === prev.nodes && s.edges === prev.edges && s.meta === prev.meta && s.settings === prev.settings && s.documentation === prev.documentation && s.dirty === prev.dirty) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ file: useDiagram.getState().serialize(), fileName: s.fileName, dirty: s.dirty }));
    } catch { /* storage full - ignore */ }
  }, 600);
});

/** Element-type counts for usage statistics (no names / content). */
export function elementTypeCounts(nodes) {
  const out = {};
  for (const n of nodes) out[n.data.elementType] = (out[n.data.elementType] || 0) + 1;
  return out;
}
