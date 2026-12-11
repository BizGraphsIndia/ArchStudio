import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, X, Send, Trash2, Maximize2, Minimize2, Download, Copy, Paperclip, Loader2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useDiagram } from '../lib/store.js';
import { summarizeDiagram, renderMarkdown } from '../lib/docgen.js';
import { saveLocalFile } from '../lib/fileio.js';
import { NAV } from './Sidebar.jsx';

const KEY = 'archflow.chat';
const SUGGESTIONS = [
  'Explain the open diagram in plain language',
  'Review my diagram for risks and missing pieces',
  'Which arrows are missing transfer mode or protocol?',
  'When should I use an aDSO vs a CompositeProvider?',
  'Compare SAC live vs import connections',
  'How do Replication Flows in BDC handle deltas?',
];

export default function ChatBot({ open, setOpen }) {
  const { user } = useAuth();
  const loc = useLocation();
  const [messages, setMessages] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [big, setBig] = useState(false);
  const [withDiagram, setWithDiagram] = useState(user?.preferences?.chatIncludeDiagram !== false);
  const [status, setStatus] = useState(null);
  const nodeCount = useDiagram((s) => s.nodes.length);
  const diagramName = useDiagram((s) => s.meta.name);
  const listRef = useRef(null);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(messages.slice(-60))); }, [messages]);
  useEffect(() => { listRef.current?.scrollTo(0, listRef.current.scrollHeight); }, [messages, busy, open]);
  useEffect(() => { if (open && user && !status) api('/ai/status').then(setStatus).catch(() => {}); }, [open, user, status]);

  const page = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))?.label || 'App';

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    const next = [...messages, { role: 'user', content: q }];
    setMessages(next); setInput(''); setBusy(true);
    try {
      const diagram = withDiagram && nodeCount ? summarizeDiagram(useDiagram.getState()) : null;
      const r = await api('/ai/chat', { method: 'POST', body: { messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })), diagram, page } });
      setMessages((m) => [...m, { role: 'assistant', content: r.reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: e.message, error: true }]);
    } finally { setBusy(false); }
  };

  const exportChat = () => {
    const md = messages.map((m) => `**${m.role === 'user' ? 'You' : 'Assistant'}:**\n\n${m.content}\n`).join('\n---\n\n');
    saveLocalFile(`# ArchFlow chat\n\n${md}`, 'archflow-chat.md', 'text/markdown');
  };

  if (!open) {
    return (
      <button className="chat-fab" onClick={() => setOpen(true)} title="AI Assistant">
        <Bot size={24} />
      </button>
    );
  }

  return (
    <div className={`chat-panel${big ? ' big' : ''}`}>
      <div className="chat-head">
        <Bot size={18} />
        <div className="chat-title">
          <b>AI Assistant</b>
          <span>{status ? (status.configured ? `${status.provider} · ${status.model}` : 'AI not configured') : 'Ask about SAP, cloud & your diagram'}</span>
        </div>
        <button className="icon-btn sm light" title="Save chat to PC" onClick={exportChat} disabled={!messages.length}><Download size={15} /></button>
        <button className="icon-btn sm light" title="Clear conversation" onClick={() => setMessages([])}><Trash2 size={15} /></button>
        <button className="icon-btn sm light" title={big ? 'Smaller' : 'Larger'} onClick={() => setBig(!big)}>{big ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        <button className="icon-btn sm light" title="Close" onClick={() => setOpen(false)}><X size={16} /></button>
      </div>

      <div className="chat-list" ref={listRef}>
        {!user && <div className="chat-empty">Please sign in to use the AI assistant.</div>}
        {user && !messages.length && (
          <div className="chat-empty">
            <p>Hi {user.fullName.split(' ')[0]}, I can explain SAP and cloud concepts, review your open diagram and help you write documentation.</p>
            {status && !status.configured && <p className="warn">The AI provider is not configured yet. Add an API key (or a local Ollama model) in <code>server/.env</code>. See Help.</p>}
            <div className="chat-suggest">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role}${m.error ? ' error' : ''}`}>
            {m.role === 'assistant' ? (
              <>
                <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) }} />
                {!m.error && <button className="chat-copy" title="Copy" onClick={() => navigator.clipboard.writeText(m.content)}><Copy size={12} /></button>}
              </>
            ) : <div>{m.content}</div>}
          </div>
        ))}
        {busy && <div className="chat-msg assistant"><Loader2 size={16} className="spin" /> Thinking…</div>}
      </div>

      {user && (
        <div className="chat-input">
          <label className={`chat-ctx${withDiagram && nodeCount ? ' on' : ''}`} title="Send a summary of the open diagram with your question">
            <input type="checkbox" checked={withDiagram} onChange={(e) => setWithDiagram(e.target.checked)} />
            <Paperclip size={13} />
            {nodeCount ? `Include “${diagramName}” (${nodeCount} elements)` : 'No diagram open'}
          </label>
          <div className="chat-input-row">
            <textarea
              rows={2}
              value={input}
              placeholder="Ask anything… (Enter to send, Shift+Enter for new line)"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            />
            <button className="btn primary" onClick={() => send()} disabled={busy || !input.trim()}><Send size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
