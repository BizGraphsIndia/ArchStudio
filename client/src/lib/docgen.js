import { getElement, EDGE_FIELDS, DIAGRAM_TYPES, ALL_CATEGORIES } from '../catalog/catalog.js';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const fieldLabel = (el, k) => el.fields.find((f) => f.k === k)?.l || k;
const edgeFieldLabel = (k) => EDGE_FIELDS.find((f) => f.k === k)?.l || k;

function propsText(el, data) {
  const items = Object.entries(data.props || {})
    .filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${fieldLabel(el, k)}: ${v === true ? 'Yes' : v}`);
  for (const c of data.custom || []) if (c.key) items.push(`${c.key}: ${c.value ?? ''}`);
  return items;
}

/** Compact, content-only description of the diagram used as AI context. */
export function summarizeDiagram(state) {
  const { meta, nodes, edges } = state;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const groups = nodes.filter((n) => n.type === 'group');
  const inside = (n, g) => {
    const w = n.measured?.width || n.width || 150, h = n.measured?.height || n.height || 60;
    return n.id !== g.id && n.position.x >= g.position.x && n.position.y >= g.position.y &&
      n.position.x + w <= g.position.x + (g.width || g.measured?.width || 0) &&
      n.position.y + h <= g.position.y + (g.height || g.measured?.height || 0);
  };
  return {
    name: meta.name, type: meta.type, description: meta.description, author: meta.author, version: meta.version,
    elements: nodes.map((n) => {
      const el = getElement(n.data.elementType);
      const container = groups.find((g) => inside(n, g));
      return {
        id: n.id, label: n.data.label, elementType: el.label, platform: el.categoryName,
        description: n.data.description || undefined,
        properties: Object.fromEntries(propsText(el, n.data).map((t) => t.split(/: (.*)/s).slice(0, 2))),
        container: container ? container.data.label : undefined,
      };
    }),
    connections: edges.map((e) => ({
      from: byId[e.source]?.data.label, to: byId[e.target]?.data.label,
      label: e.data?.label || undefined, description: e.data?.description || undefined,
      properties: Object.fromEntries([
        ...Object.entries(e.data?.props || {}).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [edgeFieldLabel(k), v]),
        ...(e.data?.custom || []).filter((c) => c.key).map((c) => [c.key, c.value]),
      ]),
    })),
  };
}

/** Order nodes following the arrows (sources first). */
function flowOrder(nodes, edges) {
  const indeg = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  edges.forEach((e) => { if (indeg[e.target] !== undefined) indeg[e.target]++; });
  const q = nodes.filter((n) => indeg[n.id] === 0).sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
  const out = []; const seen = new Set();
  while (q.length) {
    const n = q.shift(); if (seen.has(n.id)) continue; seen.add(n.id); out.push(n);
    edges.filter((e) => e.source === n.id).forEach((e) => {
      indeg[e.target]--;
      const t = nodes.find((x) => x.id === e.target);
      if (t && indeg[e.target] <= 0) q.push(t);
    });
  }
  nodes.forEach((n) => { if (!seen.has(n.id)) out.push(n); });
  return out;
}

/** Deterministic documentation built from the diagram structure (works offline, no AI). */
export function generateStructuredDoc(state, { includeImage = true } = {}) {
  const { meta, nodes, edges, snapshotImage } = state;
  const dt = DIAGRAM_TYPES[meta.type] || DIAGRAM_TYPES.dataflow;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const real = nodes.filter((n) => !['group', 'note', 'text'].includes(n.type));
  const L = [];

  L.push(`# ${meta.name}`);
  L.push('');
  L.push('| Item | Value |', '|---|---|');
  L.push(`| Diagram type | ${dt.name} |`);
  if (meta.author) L.push(`| Author | ${esc(meta.author)} |`);
  L.push(`| Version | ${esc(meta.version || '1.0')} |`);
  L.push(`| Last updated | ${new Date(meta.updatedAt || Date.now()).toLocaleString()} |`);
  L.push(`| Elements / connections | ${real.length} / ${edges.length} |`);
  if (meta.tags) L.push(`| Tags | ${esc(meta.tags)} |`);
  L.push('');

  L.push('## 1. Purpose and scope', '');
  L.push(meta.description || `_This ${dt.name.toLowerCase()} diagram has no description yet. Add one in the diagram properties (click on an empty area of the canvas)._`);
  L.push('');

  if (includeImage && snapshotImage) L.push('## 2. Diagram', '', `![${esc(meta.name)}](${snapshotImage})`, '');

  // platforms
  const byCat = {};
  real.forEach((n) => { const el = getElement(n.data.elementType); (byCat[el.category] ||= []).push(n); });
  L.push(`## ${includeImage && snapshotImage ? 3 : 2}. Platforms and components`, '');
  const catOrder = ALL_CATEGORIES.map((c) => c.id).filter((id) => byCat[id]);
  if (!catOrder.length) L.push('_No components yet._', '');
  catOrder.forEach((cid) => {
    const cat = ALL_CATEGORIES.find((c) => c.id === cid);
    L.push(`### ${cat.name} (${byCat[cid].length})`, '');
    L.push('| Component | Type | Description | Key properties |', '|---|---|---|---|');
    byCat[cid].forEach((n) => {
      const el = getElement(n.data.elementType);
      L.push(`| **${esc(n.data.label)}** | ${el.label} | ${esc(n.data.description) || '–'} | ${esc(propsText(el, n.data).join('; ')) || '–'} |`);
    });
    L.push('');
  });

  // containers
  const groups = nodes.filter((n) => n.type === 'group');
  if (groups.length) {
    const sum = summarizeDiagram(state);
    L.push('### Boundaries / containers', '');
    groups.forEach((g) => {
      const members = sum.elements.filter((e) => e.container === g.data.label).map((e) => e.label);
      L.push(`- **${g.data.label}**${g.data.props?.boundaryType ? ` (${g.data.props.boundaryType})` : ''}: ${members.length ? members.join(', ') : 'no elements'}${g.data.description ? ` — ${g.data.description}` : ''}`);
    });
    L.push('');
  }

  // connections
  const n0 = includeImage && snapshotImage ? 4 : 3;
  L.push(`## ${n0}. Connections and interfaces`, '');
  if (!edges.length) L.push('_No connections yet._', '');
  else {
    L.push('| # | From | To | Label | Type | Mode | Protocol | Frequency | Description |', '|---|---|---|---|---|---|---|---|---|');
    edges.forEach((e, i) => {
      const p = e.data?.props || {};
      L.push(`| ${p.sequence || i + 1} | ${esc(byId[e.source]?.data.label)} | ${esc(byId[e.target]?.data.label)} | ${esc(e.data?.label) || '–'} | ${esc(p.flowType) || '–'} | ${esc(p.transferMode) || '–'} | ${esc(p.protocol) || '–'} | ${esc(p.frequency) || '–'} | ${esc(e.data?.description) || '–'} |`);
    });
    L.push('');
    const detailed = edges.filter((e) => e.data?.props?.transformation || e.data?.props?.security || e.data?.props?.errorHandling || e.data?.custom?.length);
    if (detailed.length) {
      L.push('### Interface details', '');
      detailed.forEach((e) => {
        const p = e.data.props || {};
        L.push(`**${byId[e.source]?.data.label} → ${byId[e.target]?.data.label}${e.data.label ? ` (${e.data.label})` : ''}**`, '');
        if (p.transformation) L.push(`- Transformation: ${p.transformation}`);
        if (p.volume) L.push(`- Volume: ${p.volume}`);
        if (p.security) L.push(`- Security: ${p.security}`);
        if (p.errorHandling) L.push(`- Error handling: ${p.errorHandling}`);
        (e.data.custom || []).filter((c) => c.key).forEach((c) => L.push(`- ${c.key}: ${c.value}`));
        L.push('');
      });
    }
  }

  // walkthrough
  L.push(`## ${n0 + 1}. ${meta.type === 'mindmap' ? 'Topic structure' : 'Flow walkthrough'}`, '');
  if (meta.type === 'mindmap') {
    const roots = real.filter((n) => !edges.some((e) => e.target === n.id));
    const walk = (n, depth, seen) => {
      if (seen.has(n.id)) return; seen.add(n.id);
      L.push(`${'  '.repeat(depth)}- ${n.data.label}${n.data.description ? ` — ${n.data.description}` : ''}`);
      edges.filter((e) => e.source === n.id).forEach((e) => byId[e.target] && walk(byId[e.target], depth + 1, seen));
    };
    const seen = new Set(); roots.forEach((r) => walk(r, 0, seen));
  } else {
    flowOrder(real, edges).forEach((n, i) => {
      const outs = edges.filter((e) => e.source === n.id);
      const el = getElement(n.data.elementType);
      let line = `${i + 1}. **${n.data.label}** (${el.label})`;
      if (n.data.description) line += ` — ${n.data.description}`;
      if (outs.length) line += `. Passes to ${outs.map((e) => `${byId[e.target]?.data.label}${e.data?.props?.condition ? ` [${e.data.props.condition}]` : ''}${e.data?.props?.transferMode ? ` (${e.data.props.transferMode})` : ''}`).join(', ')}.`;
      L.push(line);
    });
  }
  L.push('');

  // notes
  const notes = nodes.filter((n) => n.type === 'note' && (n.data.description || n.data.label));
  if (notes.length) {
    L.push(`## ${n0 + 2}. Notes`, '');
    notes.forEach((n) => L.push(`- **${n.data.label}**: ${n.data.description || ''}`));
    L.push('');
  }

  // quality checks
  const issues = [];
  const connected = new Set(edges.flatMap((e) => [e.source, e.target]));
  real.filter((n) => !connected.has(n.id) && meta.type !== 'mindmap').forEach((n) => issues.push(`**${n.data.label}** is not connected to anything.`));
  real.filter((n) => !n.data.description).slice(0, 15).forEach((n) => issues.push(`**${n.data.label}** has no description.`));
  edges.filter((e) => !e.data?.label && !e.data?.description).slice(0, 10).forEach((e) => issues.push(`Connection ${byId[e.source]?.data.label} → ${byId[e.target]?.data.label} has no label or description.`));
  L.push(`## ${n0 + (notes.length ? 3 : 2)}. Open points (automatic checks)`, '');
  L.push(issues.length ? issues.map((i) => `- ${i}`).join('\n') : '- No issues found.');
  L.push('');
  L.push('---', `_Generated by ArchFlow Studio on ${new Date().toLocaleString()}_`);
  return L.join('\n');
}

export function renderMarkdown(md) {
  return DOMPurify.sanitize(marked.parse(md || '', { gfm: true, breaks: false }), { ADD_ATTR: ['target'] });
}

/** Self-contained HTML document (for sharing or printing to PDF). */
export function markdownToHtmlDocument(md, title) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${String(title).replace(/</g, '&lt;')}</title>
<style>
body{font-family:Inter,Segoe UI,Arial,sans-serif;max-width:980px;margin:40px auto;padding:0 24px;color:#0f172a;line-height:1.55}
h1{font-size:28px;border-bottom:3px solid #1d4ed8;padding-bottom:8px}h2{margin-top:32px;color:#1e3a8a}h3{color:#334155}
table{border-collapse:collapse;width:100%;margin:12px 0;font-size:13px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#eff6ff}img{max-width:100%;border:1px solid #e2e8f0;border-radius:8px}code{background:#f1f5f9;padding:1px 4px;border-radius:4px}
@media print{body{margin:0}h2{page-break-after:avoid}table{page-break-inside:auto}tr{page-break-inside:avoid}}
</style></head><body>${renderMarkdown(md)}</body></html>`;
}
