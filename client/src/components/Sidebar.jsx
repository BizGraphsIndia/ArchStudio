import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, PenTool, LayoutTemplate, Shapes, FileText, BarChart3, UserCircle2, Settings, LifeBuoy, LogOut,
  ChevronsLeft, ChevronsRight, FolderOpen, FilePlus2, Bot, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { openDiagram } from '../lib/actions.js';

export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/editor', label: 'Diagram Designer', icon: PenTool },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/library', label: 'Element Library', icon: Shapes },
  { to: '/documentation', label: 'AI Documentation', icon: FileText },
  { to: '/statistics', label: 'Usage Statistics', icon: BarChart3 },
  { to: '/profile', label: 'My Profile', icon: UserCircle2 },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: LifeBuoy },
  { to: '/admin', label: 'User Administration', icon: ShieldCheck, admin: true },
];

export function Avatar({ user, size = 34 }) {
  const initials = (user?.fullName || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, background: user?.avatarColor || '#2563eb', fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export default function Sidebar({ collapsed, setCollapsed, onNew, onChat }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <nav className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="sb-brand">
        <img src="/favicon.svg" alt="" width={26} height={26} onClick={() => navigate('/')} />
        {!collapsed && <div className="sb-brand-text" onClick={() => navigate('/')}><b>ArchFlow</b><span>Studio</span></div>}
        <button className="icon-btn sm sb-toggle" title={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </div>

      <div className="sb-quick">
        <button className="btn primary sb-new" onClick={onNew} title="New diagram">
          <FilePlus2 size={15} />{!collapsed && <span>New diagram</span>}
        </button>
        <button className="btn ghost sb-open" title="Open diagram from PC" onClick={() => openDiagram().then((ok) => ok && navigate('/editor'))}>
          <FolderOpen size={15} />{!collapsed && <span>Open from PC</span>}
        </button>
      </div>

      <div className="sb-nav">
        {NAV.filter((n) => !n.admin || user?.role === 'admin').map(({ to, label, icon: I, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `sb-link${isActive ? ' active' : ''}`} title={collapsed ? label : undefined}>
            <I size={16} />{!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
        <button className="sb-link" onClick={onChat} title={collapsed ? 'AI Assistant' : undefined}>
          <Bot size={16} />{!collapsed && <span>AI Assistant</span>}
        </button>
      </div>

      <div className="sb-foot">
        <div className="sb-user" onClick={() => navigate('/profile')} title={user?.email}>
          <Avatar user={user} size={28} />
          {!collapsed && <div><b>{user?.fullName}</b><span>{user?.role === 'admin' ? 'Administrator' : user?.jobTitle || user?.email}</span></div>}
        </div>
        <div className="sb-foot-actions">
          <button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={16} /></button>
        </div>
      </div>
    </nav>
  );
}
