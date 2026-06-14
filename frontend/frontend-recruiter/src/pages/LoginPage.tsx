import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Eye, EyeOff, Search, Target, Award, Zap, ArrowLeft, Building2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function LoginPage() {
  const [step, setStep] = useState<'company' | 'credentials'>('company');
  const [companyAlias, setCompanyAlias] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const verifyCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyAlias.trim()) { toast.error('Please enter a company alias'); return; }
    setLoading(true);
    try {
      const res: any = await authAPI.verifyCompany(companyAlias.trim());
      setCompanyName(res.data?.name || companyAlias);
      setCompanyAlias(res.data?.companyAlias || companyAlias.trim());
      setStep('credentials');
    } catch (err: any) { toast.error(err.message || 'Company not found'); }
    finally { setLoading(false); }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(companyAlias, companyEmail, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  };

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
          <h1 className="auth-hero-title">Find the best talent<br /><span>for every role</span></h1>
          <p className="auth-hero-desc">Recruiter Portal — discover, match, and hire verified candidates.</p>
        </div>
        <div className="auth-features">
          <div className="auth-feature"><div className="auth-feature-icon amber"><Search size={18} /></div><div className="auth-feature-text"><h4>Talent Discovery</h4><p>Find verified candidates fast</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon purple"><Target size={18} /></div><div className="auth-feature-text"><h4>AI-Powered Matching</h4><p>Smart skill-based algorithms</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon emerald"><Award size={18} /></div><div className="auth-feature-text"><h4>Trust Verified</h4><p>Manager-backed candidate profiles</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon cyan"><Zap size={18} /></div><div className="auth-feature-text"><h4>Fast Hiring</h4><p>Streamlined recruitment pipeline</p></div></div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          {step === 'company' ? (
            <>
              <div className="auth-brand">
                <div className="auth-brand-icon"><Building2 size={24} /></div>
                <div className="auth-brand-title">Find Your Company</div>
                <div className="auth-brand-sub">Enter your company alias to get started</div>
              </div>
              <form onSubmit={verifyCompany}>
                <div className="form-group">
                  <label className="form-label">Company Alias</label>
                  <input className="form-input" type="text" placeholder="e.g., googleindia" value={companyAlias} onChange={e => setCompanyAlias(e.target.value)} required autoFocus />
                </div>
                <button className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: 'var(--space-4)' }}>
                  {loading ? 'Verifying...' : 'Continue'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="auth-brand">
                <div className="auth-brand-icon"><Globe size={24} /></div>
                <div className="auth-brand-title">Recruiter Login</div>
                <div className="auth-brand-sub">Sign in to {companyName}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', borderRadius: 'var(--radius-lg)', background: 'var(--surface-alt)', marginBottom: 'var(--space-4)' }}>
                <CheckCircle size={16} style={{ color: 'var(--success)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{companyName}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>@{companyAlias}</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setStep('company'); setCompanyEmail(''); setPassword(''); }} style={{ fontSize: 'var(--text-xs)' }}>
                  <ArrowLeft size={12} /> Change
                </button>
              </div>
              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label className="form-label">Company Email</label>
                  <input className="form-input" type="email" placeholder="you@company.com" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} required autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <input className="form-input" type={showPw ? 'text' : 'password'} placeholder="Your candidate account password" value={password} onChange={e => setPassword(e.target.value)} required />
                    <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>Use the password from your candidate account</div>
                </div>
                <button className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: 'var(--space-4)' }}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
