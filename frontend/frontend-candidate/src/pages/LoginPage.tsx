import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Eye, EyeOff, Shield, Sparkles, TrendingUp, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegister) {
        await signup(name, email, phone, password);
        toast.success('Account created!');
      } else {
        await login(email, password);
        toast.success('Welcome back!');
      }
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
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
          <h1 className="auth-hero-title">Build your <span>verified</span> career</h1>
          <p className="auth-hero-desc">Connect with top companies through trust-based matching, real manager endorsements, and AI-powered job recommendations.</p>
        </div>
        <div className="auth-features">
          <div className="auth-feature"><div className="auth-feature-icon emerald"><Shield size={18} /></div><div className="auth-feature-text"><h4>Trust-Based Matching</h4><p>Your verified skills and manager endorsements build a real career profile</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon cyan"><Sparkles size={18} /></div><div className="auth-feature-text"><h4>AI-Powered Jobs</h4><p>Smart recommendations based on your skills, experience, and career goals</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon purple"><TrendingUp size={18} /></div><div className="auth-feature-text"><h4>Career Progression</h4><p>Track your growth with transparent scores and feedback from past teams</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon amber"><Award size={18} /></div><div className="auth-feature-text"><h4>Verified Credentials</h4><p>Companies see endorsements from your actual managers — no fake reviews</p></div></div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon"><Globe size={24} /></div>
            <div className="auth-brand-title">{isRegister ? 'Create Account' : 'Candidate Portal'}</div>
            <div className="auth-brand-sub">{isRegister ? 'Start building your verified career profile' : 'Sign in to your candidate portal'}</div>
          </div>
          <form onSubmit={handleSubmit}>
            {isRegister && (
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" type="text" placeholder="Jordan Okafor" value={name} onChange={e => setName(e.target.value)} required /></div>
            )}
            <div className="form-group"><label className="form-label">Email Address</label><input className="form-input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required autoFocus /></div>
            {isRegister && (
              <div className="form-group"><label className="form-label">Phone Number</label><input className="form-input" type="tel" placeholder="+91 9876543210" value={phone} onChange={e => setPhone(e.target.value)} required /></div>
            )}
            <div className="form-group"><label className="form-label">Password</label><div style={{ position: 'relative' }}><input className="form-input" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} /><button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
            <button className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: 'var(--space-4)' }}>{loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}</button>
          </form>
          <div className="auth-toggle">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <a onClick={() => setIsRegister(!isRegister)}>{isRegister ? 'Sign In' : 'Register'}</a>
          </div>
        </div>
      </div>
    </div>
  );
}
