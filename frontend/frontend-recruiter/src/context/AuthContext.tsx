import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../services/api';

interface RecruiterProfile { id: string; name: string; recruiterAlias: string; companyAlias: string; companyId: string; email: string; teamName: string; title: string; }
interface AuthContextType { user: RecruiterProfile | null; token: string | null; loading: boolean; isAuthenticated: boolean; login: (companyAlias: string, companyEmail: string, password: string) => Promise<RecruiterProfile>; logout: () => void; }

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<RecruiterProfile | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('gc_recruiter_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      authAPI.me().then((res: any) => {
        const d = res.data;
        setUser({ id: d.sub, name: d.alias || '', recruiterAlias: d.alias || '', companyAlias: '', companyId: d.companyId || '', email: d.email || '', teamName: d.teamName || '', title: d.title || '' });
      }).catch(() => { localStorage.removeItem('gc_recruiter_token'); setToken(null); setUser(null); }).finally(() => setLoading(false));
    } else { setLoading(false); }
  }, [token]);

  const login = async (companyAlias: string, companyEmail: string, password: string) => {
    const res: any = await authAPI.login({ companyAlias, companyEmail, password });
    const { token: t, profile: p } = res.data;
    localStorage.setItem('gc_recruiter_token', t);
    setToken(t);
    const u: RecruiterProfile = { id: p.id, name: p.name, recruiterAlias: p.candidateAlias || p.recruiterAlias, companyAlias: p.companyAlias || '', companyId: p.companyId, email: p.email || companyEmail, teamName: p.teamName || '', title: p.title || '' };
    setUser(u);
    return u;
  };

  const logout = () => { localStorage.removeItem('gc_recruiter_token'); setToken(null); setUser(null); };

  return <AuthContext.Provider value={{ user, token, loading, isAuthenticated: !!user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() { const ctx = useContext(AuthContext); if (!ctx) throw new Error('useAuth must be used within AuthProvider'); return ctx; }
