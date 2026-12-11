import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck, HardDrive, Sparkles } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { CATEGORIES } from '../catalog/catalog.js';
import TechIcon from '../components/TechIcon.jsx';
import ChatBot from '../components/ChatBot.jsx';

export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState(false);
  const isReg = mode === 'register';
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (isReg && form.password !== form.confirm) return setErr('Passwords do not match');
    setBusy(true);
    try {
      if (isReg) await register(form.fullName, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  };

  const showcase = CATEGORIES.map((c) => c.elements[0]);

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="auth-brand"><img src="/favicon.svg" alt="" width={40} height={40} /><div><b>ArchFlow Studio</b><span>Design SAP & cloud architectures</span></div></div>
        <h1>Data flows, control flows, mind maps and architecture diagrams for SAP and the cloud.</h1>
        <div className="auth-icons">
          {showcase.map((el) => <div key={el.type} className="auth-icon"><TechIcon element={el} size={46} /><span>{el.categoryName}</span></div>)}
        </div>
        <ul className="auth-points">
          <li><HardDrive size={18} /> Your diagrams are saved only on your PC — never in the cloud.</li>
          <li><Sparkles size={18} /> Generate design documentation and ask an AI assistant.</li>
          <li><ShieldCheck size={18} /> Your account stores only your profile and usage statistics.</li>
        </ul>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <h2>{isReg ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">{isReg ? 'It takes less than a minute.' : 'Sign in to continue designing.'}</p>
          {isReg && (
            <div className="pp-field"><label>Full name</label><input required value={form.fullName} onChange={set('fullName')} autoComplete="name" /></div>
          )}
          <div className="pp-field"><label>Email</label><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></div>
          <div className="pp-field"><label>Password</label><input required type="password" minLength={isReg ? 8 : undefined} value={form.password} onChange={set('password')} autoComplete={isReg ? 'new-password' : 'current-password'} /></div>
          {isReg && <div className="pp-field"><label>Confirm password</label><input required type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></div>}
          {err && <div className="form-error">{err}</div>}
          <button className="btn primary block" disabled={busy}>{busy && <Loader2 size={16} className="spin" />} {isReg ? 'Create account' : 'Sign in'}</button>
          <p className="auth-switch">
            {isReg ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to ArchFlow? <Link to="/register">Create an account</Link></>}
          </p>
        </form>
      </div>
      <ChatBot open={chat} setOpen={setChat} />
    </div>
  );
}
