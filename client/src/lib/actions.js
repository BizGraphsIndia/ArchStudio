import { useDiagram, elementTypeCounts } from './store.js';
import { saveDiagramFile, openDiagramFile, openRecent, clearCurrentHandle } from './fileio.js';
import { TEMPLATES } from './templates.js';
import { track } from './api.js';
import { toast } from '../components/Toast.jsx';

const confirmDiscard = () => !useDiagram.getState().dirty || window.confirm('You have unsaved changes. Discard them?');

export function newDiagram(type, name, prefs) {
  if (!confirmDiscard()) return false;
  clearCurrentHandle();
  useDiagram.getState().newDiagram(type, name, prefs?.gridSize ? { gridSize: prefs.gridSize } : undefined);
  if (type === 'mindmap') {
    const t = TEMPLATES.find((x) => x.id === 'blank-mindmap').build();
    useDiagram.setState({ nodes: t.nodes, dirty: false });
  }
  track('diagram_created', { diagramType: type });
  return true;
}

export function applyTemplate(tpl, prefs) {
  if (tpl.blank && !tpl.build) return newDiagram(tpl.type, undefined, prefs);
  if (!confirmDiscard()) return false;
  clearCurrentHandle();
  const t = tpl.build();
  useDiagram.getState().loadDiagram({ ...t, meta: { ...t.meta, createdAt: new Date().toISOString() } }, null);
  useDiagram.setState({ dirty: true });
  track('template_used', { diagramType: tpl.type, meta: { template: tpl.id } });
  track('diagram_created', { diagramType: tpl.type });
  return true;
}

export async function saveDiagram(saveAs = false) {
  const s = useDiagram.getState();
  try {
    const name = await saveDiagramFile(s.serialize(), { saveAs });
    if (!name) return false;
    s.markSaved(name);
    track('diagram_saved', { diagramType: s.meta.type, elementCount: s.nodes.length, meta: { elementTypes: elementTypeCounts(s.nodes), connections: s.edges.length } });
    toast(`Saved to your PC as ${name}`);
    return true;
  } catch (e) {
    toast(`Could not save: ${e.message}`, 'error');
    return false;
  }
}

export async function openDiagram(recentEntry) {
  if (!confirmDiscard()) return false;
  try {
    const res = recentEntry ? await openRecent(recentEntry) : await openDiagramFile();
    if (!res) return false;
    useDiagram.getState().loadDiagram(res.data, res.fileName);
    const s = useDiagram.getState();
    track('diagram_opened', { diagramType: s.meta.type, elementCount: s.nodes.length });
    toast(`Opened ${res.fileName}`);
    return true;
  } catch (e) {
    toast(e.message, 'error');
    return false;
  }
}
