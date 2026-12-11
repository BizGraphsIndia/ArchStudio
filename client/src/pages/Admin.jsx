import { useEffect, useState } from 'react';
import { Shield, ShieldOff, KeyRound, Trash2, Loader2, Search } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Avatar } from '../components/Sidebar.jsx';
import { toast } from '../components/Toast.jsx';

const fmt = (d) => (d ? new Date(d).toLocaleString() : '—');

export default function Admin() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');

  const load = () => api('/admin/users').then((r) => setUsers(r.users)).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); }, []);

  const act = async (fn, okMsg) => {
    try { await fn(); toast(okMsg); load(); } catch (e) { toast(e.message, 'error'); }
  };
  const setRole = (u, role) => act(() => api(`/admin/users/${u.id}/role`, { method: 'PUT', body: { role } }), `${u.email} is now ${role === 'admin' ? 'an administrator' : 'a standard user'}`);
  const resetPw = (u) => {
    const pw = window.prompt(`New password for ${u.email} (min. 8 characters):`);
    if (pw) act(() => api(`/admin/users/${u.id}/password`, { method: 'PUT', body: { password: pw } }), 'Password reset');
  };
  const del = (u) => {
    if (window.confirm(`Delete ${u.email} and their usage statistics? Their diagram files on their PC are not affected.`)) {
      act(() => api(`/admin/users/${u.id}`, { method: 'DELETE' }), 'User deleted');
    }
  };

  const term = q.trim().toLowerCase();
  const list = (users || []).filter((u) => !term || `${u.fullName} ${u.email} ${u.company}`.toLowerCase().includes(term));
  const sum = (u, k) => u.stats[k] || 0;

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>User Administration</h1><p className="muted">Manage accounts and see each user's activity. Only administrators can see this page.</p></div>
        <div className="search-box"><Search size={16} /><input placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {!users ? <div className="center-pad"><Loader2 className="spin" /></div> : (
        <>
          <div className="kpi-row">
            <div className="kpi"><span>Users</span><b>{users.length}</b></div>
            <div className="kpi"><span>Administrators</span><b>{users.filter((u) => u.role === 'admin').length}</b></div>
            <div className="kpi"><span>Diagrams created (all users)</span><b>{users.reduce((a, u) => a + sum(u, 'diagram_created'), 0)}</b></div>
            <div className="kpi"><span>AI requests (all users)</span><b>{users.reduce((a, u) => a + sum(u, 'chat_message') + sum(u, 'ai_doc_generated'), 0)}</b></div>
          </div>
          <section className="card">
            <table className="data-table">
              <thead>
                <tr><th>User</th><th>Role</th><th>Created</th><th>Last sign-in</th><th className="num">Sign-ins</th><th className="num">Diagrams</th><th className="num">Saves</th><th className="num">AI</th><th /></tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="admin-user">
                        <Avatar user={u} size={30} />
                        <div><b>{u.fullName}{u.id === me.id ? ' (you)' : ''}</b><span>{u.email}{u.company ? ` · ${u.company}` : ''}</span></div>
                      </div>
                    </td>
                    <td>{u.role === 'admin' ? <span className="tag">Administrator</span> : <span className="muted">User</span>}</td>
                    <td>{fmt(u.createdAt)}</td>
                    <td>{fmt(u.lastLoginAt)}</td>
                    <td className="num">{sum(u, 'login')}</td>
                    <td className="num">{sum(u, 'diagram_created')}</td>
                    <td className="num">{sum(u, 'diagram_saved')}</td>
                    <td className="num">{sum(u, 'chat_message') + sum(u, 'ai_doc_generated')}</td>
                    <td className="admin-actions">
                      {u.role === 'admin'
                        ? <button className="icon-btn" title="Make standard user" onClick={() => setRole(u, 'user')}><ShieldOff size={16} /></button>
                        : <button className="icon-btn" title="Make administrator" onClick={() => setRole(u, 'admin')}><Shield size={16} /></button>}
                      <button className="icon-btn" title="Reset password" onClick={() => resetPw(u)}><KeyRound size={16} /></button>
                      {u.id !== me.id && <button className="icon-btn" title="Delete user" onClick={() => del(u)}><Trash2 size={16} /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
