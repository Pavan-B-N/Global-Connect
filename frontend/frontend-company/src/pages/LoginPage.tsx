import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Globe, Eye, EyeOff, Briefcase, Shield, Users, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [companyAlias, setCompanyAlias] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try { await login(companyAlias, password); toast.success('Welcome!'); }
    catch (err: any) { toast.error(err.message); } finally { setLoading(false); }
  };

  const { requirePasswordReset, isAuthenticated } = useAuth();
  if (isAuthenticated && requirePasswordReset) return <Navigate to="/reset-password" replace />;
  if (isAuthenticated) return <Navigate to="/" replace />;

  return (
    <div className="auth-page">
      <div className="auth-bg-glow-1" />
      <div className="auth-bg-glow-2" />
      <div className="auth-left">
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <div className="auth-brand-icon"><Globe size={24} /></div>
            <span className="auth-brand-title">Global Connect</span>
          </div>
          <h1 className="auth-hero-title">Hire verified talent<br /><span>with confidence</span></h1>
          <p className="auth-hero-desc">Company Portal — post jobs, find candidates, and build your team.</p>
        </div>
        <div className="auth-features">
          <div className="auth-feature"><div className="auth-feature-icon purple"><Briefcase size={18} /></div><div className="auth-feature-text"><h4>Smart Hiring</h4><p>AI-matched candidates for every role</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon cyan"><Shield size={18} /></div><div className="auth-feature-text"><h4>Verified Talent</h4><p>Trust scores backed by real data</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon emerald"><Users size={18} /></div><div className="auth-feature-text"><h4>Recruiter Network</h4><p>Access vetted recruiters on demand</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon amber"><BarChart3 size={18} /></div><div className="auth-feature-text"><h4>Hiring Analytics</h4><p>Track pipeline and conversion rates</p></div></div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon"><Globe size={24} /></div>
            <div className="auth-brand-title">Company Portal</div>
            <div className="auth-brand-sub">Sign in to manage your hiring</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label className="form-label">Company Alias</label><input className="form-input" placeholder="stripe" value={companyAlias} onChange={e => setCompanyAlias(e.target.value)} required autoFocus /></div>
            <div className="form-group"><label className="form-label">Password</label><div style={{ position: 'relative' }}><input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required /><button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
            <button className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: 'var(--space-4)' }}>{loading ? 'Signing in...' : 'Sign In'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
