import { useState } from 'react';
import { Loader2, Save, KeyRound, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { api, setToken } from '../lib/api.js';
import { Avatar } from '../components/Sidebar.jsx';
import { toast } from '../components/Toast.jsx';

const COLORS = ['#2563eb', '#0891b2', '#0d9488', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#7c3aed', '#475569'];

export default function Profile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ fullName: user.fullName, jobTitle: user.jobTitle, company: user.company, bio: user.bio, avatarColor: user.avatarColor });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState('');
  const [delPw, setDelPw] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    setBusy('p');
    try { const r = await api('/profile', { method: 'PUT', body: f }); setUser(r.user); toast('Profile saved'); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const changePw = async () => {
    if (pw.newPassword !== pw.confirm) return toast('New passwords do not match', 'error');
    setBusy('pw');
    try { await api('/profile/password', { method: 'PUT', body: pw }); setPw({ currentPassword: '', newPassword: '', confirm: '' }); toast('Password changed'); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const del = async () => {
    if (!window.confirm('Delete your account and all usage statistics? Diagram files on your PC are not affected.')) return;
    try { await api('/profile', { method: 'DELETE', body: { password: delPw } }); setToken(null); setUser(null); }
    catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="page narrow">
      <div className="page-head"><div><h1>My Profile</h1><p className="muted">Your account details are stored in the ArchFlow database.</p></div></div>

      <section className="card profile-card">
        <div className="profile-top">
          <Avatar user={{ ...user, ...f }} size={72} />
          <div>
            <h2>{f.fullName || '—'} {user.role === 'admin' && <span className="tag">Administrator</span>}</h2>
            <p className="muted">{[f.jobTitle, f.company].filter(Boolean).join(' · ') || user.email}</p>
            <p className="muted small">Member since {new Date(user.createdAt).toLocaleDateString()} · last sign-in {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : '—'}</p>
          </div>
        </div>
        <div className="pp-field">
          <label>Avatar colour</label>
          <div className="pp-swatches">{COLORS.map((c) => <button key={c} className={`pp-swatch lg${f.avatarColor === c ? ' on' : ''}`} style={{ background: c }} onClick={() => setF({ ...f, avatarColor: c })} />)}</div>
        </div>
        <div className="form-grid">
          <div className="pp-field"><label>Full name</label><input value={f.fullName} onChange={set('fullName')} /></div>
          <div className="pp-field"><label>Email</label><input value={user.email} disabled /></div>
          <div className="pp-field"><label>Job title</label><input value={f.jobTitle} placeholder="e.g. SAP BW/4HANA Architect" onChange={set('jobTitle')} /></div>
          <div className="pp-field"><label>Company</label><input value={f.company} onChange={set('company')} /></div>
        </div>
        <div className="pp-field"><label>About me / expertise</label><textarea rows={3} value={f.bio} onChange={set('bio')} /></div>
        <button className="btn primary" onClick={save} disabled={busy === 'p'}>{busy === 'p' ? <Loader2 size={16} className="spin" /> : <Save size={16} />} Save profile</button>
      </section>

      <section className="card">
        <h3><KeyRound size={17} /> Change password</h3>
        <div className="form-grid three">
          <div className="pp-field"><label>Current password</label><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div className="pp-field"><label>New password</label><input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <div className="pp-field"><label>Confirm</label><input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
        </div>
        <button className="btn" onClick={changePw} disabled={busy === 'pw' || !pw.newPassword}>Update password</button>
      </section>

      <section className="card danger-zone">
        <h3><Trash2 size={17} /> Delete account</h3>
        <p className="muted small">Removes your profile and usage statistics from the database. Diagram files on your PC stay untouched.</p>
        <div className="row-gap">
          <input type="password" placeholder="Your password" value={delPw} onChange={(e) => setDelPw(e.target.value)} />
          <button className="btn danger" disabled={!delPw} onClick={del}>Delete my account</button>
        </div>
      </section>
    </div>
  );
}
