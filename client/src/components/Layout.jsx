import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar, { NAV } from './Sidebar.jsx';
import ChatBot from './ChatBot.jsx';
import NewDiagramDialog from './NewDiagramDialog.jsx';
import { track } from '../lib/api.js';
import { useDiagram } from '../lib/store.js';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('archflow.sb') === '1');
  const [chatOpen, setChatOpen] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();

  useEffect(() => { localStorage.setItem('archflow.sb', collapsed ? '1' : '0'); }, [collapsed]);
  useEffect(() => {
    const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setCollapsed((c) => !c); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    const page = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))?.label;
    if (page) track('page_view', { meta: { page } });
  }, [loc.pathname]);

  // warn before closing the tab with unsaved changes
  useEffect(() => {
    const h = (e) => { if (useDiagram.getState().dirty && useDiagram.getState().nodes.length) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, []);

  return (
    <div className={`app-shell${loc.pathname.startsWith('/editor') ? ' is-editor' : ''}`}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} onNew={() => setShowNew(true)} onChat={() => setChatOpen(true)} />
      <main className="app-main">
        <Outlet context={{ openNew: () => setShowNew(true), openChat: () => setChatOpen(true) }} />
      </main>
      <ChatBot open={chatOpen} setOpen={setChatOpen} />
      {showNew && <NewDiagramDialog onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); navigate('/editor'); }} />}
    </div>
  );
}
