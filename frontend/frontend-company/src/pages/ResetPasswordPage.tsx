import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function ResetPasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const { clearPasswordReset } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    if (newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (newPassword === currentPassword) { toast.error('New password must be different from current'); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword({ currentPassword, newPassword });
      toast.success('Password changed successfully!');
      clearPasswordReset();
      navigate('/');
    } catch (err: any) { toast.error(err.message); } finally { setLoading(false); }
  };

  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNum = /[0-9]/.test(newPassword);
  const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
  const isLong = newPassword.length >= 8;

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
          <h1 className="auth-hero-title">Secure your<br /><span>account</span></h1>
          <p className="auth-hero-desc">You must set a new password before accessing the Company Portal.</p>
        </div>
        <div className="auth-features">
          <div className="auth-feature"><div className="auth-feature-icon purple"><Lock size={18} /></div><div className="auth-feature-text"><h4>First-Time Setup</h4><p>Replace the temporary password with your own</p></div></div>
          <div className="auth-feature"><div className="auth-feature-icon emerald"><ShieldCheck size={18} /></div><div className="auth-feature-text"><h4>Strong Security</h4><p>Use at least 8 characters with mixed case</p></div></div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon" style={{ background: 'linear-gradient(135deg, var(--amber-500), var(--rose-500))' }}><Lock size={24} /></div>
            <div className="auth-brand-title">Reset Password</div>
            <div className="auth-brand-sub">Set a new password to continue</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Current (Temporary) Password</label>
              <div style={{ position: 'relative' }}>
                <input className="form-input" type={showCurrent ? 'text' : 'password'} placeholder="Enter your temp password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required autoFocus />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <div style={{ position: 'relative' }}>
                <input className="form-input" type={showNew ? 'text' : 'password'} placeholder="Choose a strong password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowNew(!showNew)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>{showNew ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              {newPassword && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                  {[{ ok: isLong, label: '8+ chars' }, { ok: hasUpper, label: 'Uppercase' }, { ok: hasLower, label: 'Lowercase' }, { ok: hasNum, label: 'Number' }, { ok: hasSpecial, label: 'Special' }].map(r => (
                    <span key={r.label} style={{ fontSize: 'var(--text-xs)', padding: '2px 8px', borderRadius: 'var(--radius-full)', background: r.ok ? 'var(--emerald-500)' : 'var(--surface-3)', color: r.ok ? '#fff' : 'var(--text-muted)', transition: 'all 0.2s' }}>{r.label}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input className="form-input" type="password" placeholder="Re-enter new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
              {confirmPassword && confirmPassword !== newPassword && (
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--rose-500)', marginTop: 4, display: 'block' }}>Passwords do not match</span>
              )}
            </div>
            <button className="btn btn-primary btn-lg" disabled={loading || !isLong} style={{ width: '100%', marginTop: 'var(--space-4)' }}>{loading ? 'Updating...' : 'Set New Password'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
