import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { restoreDraft } from './lib/store.js';
import Layout from './components/Layout.jsx';
import Toaster from './components/Toast.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Editor from './pages/Editor.jsx';
import Templates from './pages/Templates.jsx';
import Library from './pages/Library.jsx';
import Documentation from './pages/Documentation.jsx';
import Statistics from './pages/Statistics.jsx';
import Profile from './pages/Profile.jsx';
import Settings, { applyTheme } from './pages/Settings.jsx';
import Help from './pages/Help.jsx';
import Admin from './pages/Admin.jsx';

restoreDraft();

function Gate() {
  const { user, loading } = useAuth();
  useEffect(() => { applyTheme(user?.preferences?.theme); }, [user]);
  if (loading) return <div className="center-pad full"><Loader2 className="spin" /></div>;
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/library" element={<Library />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/help" element={<Help />} />
        {user.role === 'admin' && <Route path="/admin" element={<Admin />} />}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Gate />
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  );
}
