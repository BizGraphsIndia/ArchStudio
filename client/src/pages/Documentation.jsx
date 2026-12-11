import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ListTree, Save, FileDown, Printer, Eye, Pencil, Loader2, Paperclip, PenTool, FolderOpen, Copy } from 'lucide-react';
import { useDiagram } from '../lib/store.js';
import { api, track } from '../lib/api.js';
import { generateStructuredDoc, summarizeDiagram, renderMarkdown, markdownToHtmlDocument } from '../lib/docgen.js';
import { saveLocalFile, safeFileName } from '../lib/fileio.js';
import { openDiagram } from '../lib/actions.js';
import { DIAGRAM_TYPES } from '../catalog/catalog.js';
import { toast } from '../components/Toast.jsx';

const SECTIONS = [
  'Executive summary', 'Scope & objectives', 'Architecture overview', 'Component catalogue', 'Data / control flow walkthrough',
  'Interfaces & integration details', 'Security & authorisation', 'Non-functional requirements', 'Operations & monitoring',
  'Risks & open points', 'Recommendations', 'Glossary',
];

export default function Documentation() {
  const navigate = useNavigate();
  const { meta, nodes, edges, documentation, setDocumentation, snapshotImage } = useDiagram();
  const [md, setMd] = useState(documentation || '');
  const [mode, setMode] = useState('preview');
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [audience, setAudience] = useState('technical');
  const [sections, setSections] = useState(SECTIONS.slice(0, 7).concat(['Risks & open points']));
  const [extra, setExtra] = useState('');
  const [includeImage, setIncludeImage] = useState(true);

  useEffect(() => { api('/ai/status').then(setAiStatus).catch(() => setAiStatus({ configured: false })); }, []);
  useEffect(() => { setMd(documentation || ''); }, [documentation]);

  const state = useDiagram.getState;
  const structured = () => {
    const doc = generateStructuredDoc(state(), { includeImage });
    setMd(doc); setMode('preview');
    track('doc_generated', { diagramType: meta.type, elementCount: nodes.length, meta: { kind: 'structured' } });
  };

  const withAI = async () => {
    setBusy(true);
    try {
      const r = await api('/ai/document', { method: 'POST', body: { diagram: summarizeDiagram(state()), audience, sections, extraInstructions: extra } });
      let doc = r.markdown;
      if (includeImage && snapshotImage) {
        const firstH2 = doc.indexOf('\n## ');
        const img = `\n## Diagram\n\n![${meta.name}](${snapshotImage})\n`;
        doc = firstH2 > -1 ? doc.slice(0, firstH2) + img + doc.slice(firstH2) : img + doc;
      }
      setMd(doc); setMode('preview');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const base = safeFileName(meta.name);
  const saveMd = async () => { if (await saveLocalFile(md, `${base} - documentation.md`, 'text/markdown')) { track('doc_exported', { meta: { format: 'md' } }); toast('Documentation saved to your PC'); } };
  const saveHtml = async () => { if (await saveLocalFile(markdownToHtmlDocument(md, meta.name), `${base} - documentation.html`, 'text/html')) { track('doc_exported', { meta: { format: 'html' } }); toast('Documentation saved to your PC'); } };
  const print = () => {
    const w = window.open('', '_blank');
    if (!w) return toast('Allow pop-ups to print', 'error');
    w.document.write(markdownToHtmlDocument(md, meta.name)); w.document.close();
    setTimeout(() => w.print(), 400);
    track('doc_exported', { meta: { format: 'pdf' } });
  };
  const attach = () => { setDocumentation(md); toast('Attached to the diagram — it will be included the next time you save the diagram file'); };

  if (!nodes.length) {
    return (
      <div className="page">
        <div className="page-head"><div><h1>AI Documentation</h1><p className="muted">Turn a diagram into solution design documentation.</p></div></div>
        <div className="card empty-state">
          <ListTree size={36} />
          <b>No diagram is open</b>
          <p className="muted">Open a diagram file from your PC or create one in the designer, then come back here.</p>
          <div className="row-gap">
            <button className="btn ghost" onClick={() => openDiagram()}><FolderOpen size={16} /> Open from PC</button>
            <button className="btn primary" onClick={() => navigate('/editor')}><PenTool size={16} /> Go to designer</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page doc-page">
      <div className="page-head">
        <div>
          <h1>AI Documentation</h1>
          <p className="muted">{meta.name} · {DIAGRAM_TYPES[meta.type]?.name} · {nodes.length} elements · {edges.length} connections</p>
        </div>
        <button className="btn ghost" onClick={() => navigate('/editor')}><PenTool size={16} /> Back to diagram</button>
      </div>

      <div className="doc-layout">
        <aside className="card doc-options">
          <h3>1. Generate</h3>
          <button className="btn block" onClick={structured}><ListTree size={16} /> Structured document (offline)</button>
          <p className="muted small">Built instantly from elements, properties and arrows. No AI involved.</p>

          <div className="divider" />
          <div className="pp-field">
            <label>Audience</label>
            <select value={audience} onChange={(e) => setAudience(e.target.value)}>
              <option value="technical">Technical (architects, developers)</option>
              <option value="business">Business stakeholders</option>
              <option value="executive">Executives (short)</option>
              <option value="operations">Operations / support team</option>
            </select>
          </div>
          <div className="pp-field">
            <label>Sections</label>
            <div className="check-grid">
              {SECTIONS.map((s) => (
                <label key={s} className="pp-check">
                  <input type="checkbox" checked={sections.includes(s)} onChange={(e) => setSections(e.target.checked ? [...sections, s] : sections.filter((x) => x !== s))} />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="pp-field"><label>Extra instructions</label><textarea rows={3} value={extra} placeholder="e.g. Write in German. Follow our SDD template. Mention SOX controls." onChange={(e) => setExtra(e.target.value)} /></div>
          <label className="pp-check"><input type="checkbox" checked={includeImage} onChange={(e) => setIncludeImage(e.target.checked)} /> <span>Include diagram image {snapshotImage ? '' : '(open via the Document button in the designer)'}</span></label>
          <button className="btn primary block" disabled={busy || aiStatus?.configured === false} onClick={withAI}>
            {busy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} {busy ? 'Writing…' : 'Generate with AI'}
          </button>
          {aiStatus?.configured === false && <p className="warn small">AI is not configured on the server. Set AI_PROVIDER in server/.env (see Help). The offline document still works.</p>}
          {aiStatus?.configured && <p className="muted small">Uses {aiStatus.provider} · {aiStatus.model}. A summary of the diagram is sent to the AI provider; nothing is stored.</p>}

          <div className="divider" />
          <h3>2. Keep it</h3>
          <div className="doc-save">
            <button className="btn ghost sm" disabled={!md} onClick={saveMd}><Save size={15} /> Markdown</button>
            <button className="btn ghost sm" disabled={!md} onClick={saveHtml}><FileDown size={15} /> HTML</button>
            <button className="btn ghost sm" disabled={!md} onClick={print}><Printer size={15} /> Print / PDF</button>
            <button className="btn ghost sm" disabled={!md} onClick={() => { navigator.clipboard.writeText(md); toast('Copied'); }}><Copy size={15} /> Copy</button>
            <button className="btn ghost sm" disabled={!md} onClick={attach}><Paperclip size={15} /> Attach to diagram</button>
          </div>
        </aside>

        <section className="card doc-view">
          <div className="doc-tabs">
            <button className={mode === 'preview' ? 'on' : ''} onClick={() => setMode('preview')}><Eye size={15} /> Preview</button>
            <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}><Pencil size={15} /> Edit Markdown</button>
          </div>
          {!md ? (
            <div className="empty-state"><Sparkles size={32} /><b>No documentation yet</b><p className="muted">Choose “Structured document” or “Generate with AI” on the left.</p></div>
          ) : mode === 'edit' ? (
            <textarea className="doc-editor" value={md} onChange={(e) => setMd(e.target.value)} />
          ) : (
            <article className="md doc-md" dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />
          )}
        </section>
      </div>
    </div>
  );
}
