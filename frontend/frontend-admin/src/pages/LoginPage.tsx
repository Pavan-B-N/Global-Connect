import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, Building2, Users, BarChart3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login, token } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  if (token) { nav('/', { replace: true }); return null; }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) { toast.error('All fields required'); return; }
    setBusy(true);
    try { await login(email.trim(), password); toast.success('Welcome back, Admin!'); nav('/', { replace: true }); }
    catch (err: any) { toast.error(err.response?.data?.error?.message || err.message || 'Login failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-glow-1" />
      <div className="auth-bg-glow-2" />
      <div className="auth-left">
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <div className="auth-brand-icon"><ShieldCheck size={24} /></div>
            <span className="auth-brand-title">Global Connect</span>
          </div>
          <h1 className="auth-hero-title">Trust-Based<br /><span>Hiring Platform</span><br />Administration</h1>
          <p className="auth-hero-desc" style={{ marginBottom: 'var(--space-5)' }}>Review company registrations, verify documents, manage companies, and maintain platform integrity — all from one unified control center.</p>
        </div>
        <div className="auth-features">
          <div className="auth-feature"><div className="auth-feature-icon emerald"><Building2 size={18} /></div><div className="auth-feature-text"><h4>Company Verification</h4><p>Review registrations, verify documents, and approve companies for the platform.</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon cyan"><Users size={18} /></div><div className="auth-feature-text"><h4>Company Management</h4><p>Block or unblock companies, edit details, and manage branch offices.</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon amber"><BarChart3 size={18} /></div><div className="auth-feature-text"><h4>Company Analytics</h4><p>Track verification pipeline, company activity, and recruiter distribution at a glance.</p></div></div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon"><ShieldCheck size={24} /></div>
            <div className="auth-brand-title">Admin Portal</div>
            <div className="auth-brand-sub">Sign in to manage the platform</div>
          </div>
          <form onSubmit={submit}>
            <div className="form-group"><label className="form-label">Email Address</label><input className="form-input" type="email" placeholder="admin@globalconnect.dev" value={email} onChange={e => setEmail(e.target.value)} autoFocus /></div>
            <div className="form-group"><label className="form-label">Password</label><div style={{ position: 'relative' }}><input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} /><button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
            <button className="btn btn-primary btn-lg" disabled={busy} style={{ width: '100%', marginTop: 'var(--space-4)' }}>{busy ? 'Authenticating...' : 'Sign In'}</button>
          </form>
          <div style={{ marginTop: 'var(--space-6)', padding: 'var(--space-4)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', textAlign: 'center' }}>This is a restricted admin portal. Unauthorized access attempts are logged and monitored.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
