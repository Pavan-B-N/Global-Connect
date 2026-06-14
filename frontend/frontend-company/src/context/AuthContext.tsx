import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../services/api';

interface CompanyProfile { id: string; name: string; companyAlias: string; }
interface AuthContextType { user: CompanyProfile | null; token: string | null; loading: boolean; isAuthenticated: boolean; requirePasswordReset: boolean; login: (companyAlias: string, password: string) => Promise<CompanyProfile>; logout: () => void; clearPasswordReset: () => void; }
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CompanyProfile | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('gc_company_token'));
  const [loading, setLoading] = useState(true);
  const [requirePasswordReset, setRequirePasswordReset] = useState(false);

  useEffect(() => {
    if (token) {
      authAPI.me().then((r: any) => { const d = r.data; setUser({ id: d.sub, name: d.alias || '', companyAlias: d.alias || '' }); })
        .catch(() => { localStorage.removeItem('gc_company_token'); setToken(null); setUser(null); }).finally(() => setLoading(false));
    } else setLoading(false);
  }, [token]);

  const login = async (companyAlias: string, password: string) => {
    const r: any = await authAPI.login({ companyAlias, password });
    const { token: t, profile: p, requirePasswordReset: rpr } = r.data;
    localStorage.setItem('gc_company_token', t);
    setToken(t);
    if (rpr) setRequirePasswordReset(true);
    const u: CompanyProfile = { id: p.id, name: p.name, companyAlias: p.companyAlias };
    setUser(u);
    return u;
  };

  const clearPasswordReset = () => setRequirePasswordReset(false);
  const logout = () => { localStorage.removeItem('gc_company_token'); setToken(null); setUser(null); setRequirePasswordReset(false); };
  return <AuthContext.Provider value={{ user, token, loading, isAuthenticated: !!user, requirePasswordReset, login, logout, clearPasswordReset }}>{children}</AuthContext.Provider>;
}

export function useAuth() { const c = useContext(AuthContext); if (!c) throw new Error('useAuth must be used within AuthProvider'); return c; }
