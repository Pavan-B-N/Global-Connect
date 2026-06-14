import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, STORAGE_KEY } from '../services/api';

interface AdminProfile { _id: string; email: string; name: string; role: string; }
interface AuthCtx { user: AdminProfile | null; token: string; loading: boolean; login: (email: string, password: string) => Promise<void>; logout: () => void; }

const Ctx = createContext<AuthCtx>({} as AuthCtx);
export const useAuth = () => useContext(Ctx);

const PROFILE_KEY = 'gc_admin_profile';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminProfile | null>(() => {
    try { const s = localStorage.getItem(PROFILE_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [loading, setLoading] = useState(!!localStorage.getItem(STORAGE_KEY) && !localStorage.getItem(PROFILE_KEY));

  const loadMe = useCallback(async () => {
    try {
      const me = await authAPI.me();
      // me contains JWT claims: { sub, role, alias?, iat, exp }
      // If we have a stored profile, keep it; otherwise build from JWT claims
      if (!user) {
        setUser(prev => prev || { _id: me.sub, email: '', name: me.alias || 'Admin', role: me.role });
      }
    } catch { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(PROFILE_KEY); setToken(''); setUser(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (token) loadMe(); else setLoading(false); }, [token, loadMe]);

  const login = async (email: string, password: string) => {
    const data = await authAPI.login(email, password);
    localStorage.setItem(STORAGE_KEY, data.token);
    setToken(data.token);
    const profile: AdminProfile = {
      _id: data.profile?.id || '',
      email: data.profile?.email || email,
      name: data.profile?.name || 'Admin',
      role: data.role || 'admin',
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PROFILE_KEY);
    setToken('');
    setUser(null);
  };

  return <Ctx.Provider value={{ user, token, loading, login, logout }}>{children}</Ctx.Provider>;
}
