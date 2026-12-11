import { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar } from 'recharts';
import { Loader2, Table2, LineChart as LineIcon } from 'lucide-react';
import { api } from '../lib/api.js';
import { DIAGRAM_TYPES, getElement } from '../catalog/catalog.js';

// Categorical order (fixed, never cycled): blue, orange, aqua
const S1 = 'var(--series-1)', S2 = 'var(--series-2)', S3 = 'var(--series-3)';

const LABELS = {
  login: 'Sign-ins', diagram_created: 'Diagrams created', diagram_opened: 'Diagrams opened', diagram_saved: 'Saved to PC',
  diagram_exported: 'Exports (PNG/SVG/JSON)', template_used: 'Templates used', doc_generated: 'Structured docs', doc_exported: 'Docs exported',
  ai_doc_generated: 'AI documents', chat_message: 'Assistant questions', register: 'Account created', logout: 'Sign-outs',
};

const axisProps = { stroke: 'var(--text-3)', fontSize: 12, tickLine: false, axisLine: false };
const tipStyle = { background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 13 };

export default function Statistics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState([]);
  const [err, setErr] = useState('');
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    setData(null);
    api(`/stats/summary?days=${days}`).then(setData).catch((e) => setErr(e.message));
    api('/stats/recent?limit=25').then((r) => setRecent(r.events)).catch(() => {});
  }, [days]);

  const t = data?.totals || {};
  const kpis = [
    ['Sign-ins', t.login], ['Diagrams created', t.diagram_created], ['Saved to PC', t.diagram_saved], ['Exports', t.diagram_exported],
    ['AI documents', t.ai_doc_generated], ['Assistant questions', t.chat_message],
  ];
  const timeline = (data?.timeline || []).map((d) => ({ ...d, day: new Date(d.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) }));
  const types = Object.entries(data?.diagramTypes || {}).map(([k, v]) => ({ name: DIAGRAM_TYPES[k]?.name || k, count: v }));
  const elements = (data?.elementTypes || []).map((e) => ({ name: getElement(e.type).label, count: e.count }));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Usage Statistics</h1>
          <p className="muted">Your activity, stored in the ArchFlow database. Only event counts are recorded — never diagram content.</p>
        </div>
        <div className="chips">
          {[7, 30, 90, 365].map((d) => <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d === 365 ? '1 year' : `${d} days`}</button>)}
          <button className={asTable ? 'on' : ''} onClick={() => setAsTable(!asTable)} title="Toggle table view">{asTable ? <LineIcon size={14} /> : <Table2 size={14} />} {asTable ? 'Charts' : 'Table'}</button>
        </div>
      </div>
      {err && <div className="form-error">{err}</div>}
      {!data ? <div className="center-pad"><Loader2 className="spin" /></div> : (
        <>
          <div className="kpi-row six">
            {kpis.map(([l, v]) => <div key={l} className="kpi"><span>{l}</span><b>{v || 0}</b></div>)}
          </div>
          <p className="muted small">Member since {new Date(data.memberSince).toLocaleDateString()} · last sign-in {data.lastLoginAt ? new Date(data.lastLoginAt).toLocaleString() : '—'} · {data.elementsPlaced} elements in saved diagrams over this period</p>

          {asTable ? (
            <div className="card">
              <table className="data-table">
                <thead><tr><th>Activity</th><th className="num">Last {days} days</th><th className="num">All time</th></tr></thead>
                <tbody>
                  {Object.keys(LABELS).map((k) => <tr key={k}><td>{LABELS[k]}</td><td className="num">{t[k] || 0}</td><td className="num">{data.allTime?.[k] || 0}</td></tr>)}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="stats-grid">
              <section className="card span2">
                <h3>Activity over time</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={timeline} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="day" {...axisProps} minTickGap={24} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip contentStyle={tipStyle} cursor={{ stroke: 'var(--text-3)', strokeDasharray: '3 3' }} />
                    <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: 'var(--text-2)' }}>{v}</span>} />
                    <Line type="linear" dataKey="diagrams" name="Diagram activity" stroke={S1} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                    <Line type="linear" dataKey="ai" name="AI usage" stroke={S2} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                    <Line type="linear" dataKey="logins" name="Sign-ins" stroke={S3} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </section>
              <section className="card">
                <h3>Diagram types</h3>
                {types.length ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={types} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <XAxis type="number" allowDecimals={false} {...axisProps} />
                      <YAxis type="category" dataKey="name" width={100} {...axisProps} />
                      <Tooltip contentStyle={tipStyle} cursor={{ fill: 'var(--hover)' }} />
                      <Bar dataKey="count" name="Created / saved" fill={S1} radius={[0, 4, 4, 0]} barSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="muted">No diagrams in this period.</p>}
              </section>
              <section className="card">
                <h3>Most used elements (saved diagrams)</h3>
                {elements.length ? (
                  <ResponsiveContainer width="100%" height={Math.max(160, elements.length * 26)}>
                    <BarChart data={elements} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <XAxis type="number" allowDecimals={false} {...axisProps} />
                      <YAxis type="category" dataKey="name" width={150} {...axisProps} />
                      <Tooltip contentStyle={tipStyle} cursor={{ fill: 'var(--hover)' }} />
                      <Bar dataKey="count" name="Elements" fill={S1} radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="muted">Save a diagram to see which elements you use most.</p>}
              </section>
            </div>
          )}

          <section className="card mt">
            <h3>Recent activity</h3>
            <table className="data-table">
              <thead><tr><th>When</th><th>Activity</th><th>Diagram type</th><th className="num">Elements</th></tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}><td>{new Date(r.created_at).toLocaleString()}</td><td>{LABELS[r.event_type] || r.event_type}</td><td>{DIAGRAM_TYPES[r.diagram_type]?.name || '—'}</td><td className="num">{r.element_count ?? '—'}</td></tr>
                ))}
                {!recent.length && <tr><td colSpan={4} className="muted">No activity yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
