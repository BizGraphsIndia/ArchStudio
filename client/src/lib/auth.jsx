import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken, track } from './api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('archflow:logout', onLogout);
    return () => window.removeEventListener('archflow:logout', onLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(d.token);
    setUser(d.user);
  }, []);

  const register = useCallback(async (fullName, email, password) => {
    const d = await api('/auth/register', { method: 'POST', body: { fullName, email, password } });
    setToken(d.token);
    setUser(d.user);
  }, []);

  const logout = useCallback(() => {
    track('logout');
    setTimeout(() => { setToken(null); setUser(null); }, 50);
  }, []);

  return (
    <AuthCtx.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
