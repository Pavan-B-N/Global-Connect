import React, { useState } from 'react';
import { Shield, Info, Globe, User, Save, LogOut, Mail, Hash, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { profileAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, logout, refreshProfile } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    if (!name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      await profileAPI.updateName(name.trim());
      await refreshProfile();
      setEditingName(false);
      toast.success('Name updated');
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Settings</h1></div>
      </header>
      <div className="app-content page-enter" style={{ maxWidth: 640, margin: '0 auto' }}>
        {/* Account Info */}
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <h3 style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-5)' }}><Shield size={16} /> Account Information</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {/* Name — editable */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <User size={16} style={{ color: 'var(--text-muted)' }} />
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>Name</div>
                  {editingName ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <input className="form-input" value={name} onChange={e => setName(e.target.value)} style={{ width: 240, padding: '6px 12px' }} autoFocus />
                      <button className="btn btn-primary btn-sm" onClick={saveName} disabled={saving}><Save size={12} /></button>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setEditingName(false); setName(user?.name || ''); }}>Cancel</button>
                    </div>
                  ) : (
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>{user?.name}</div>
                  )}
                </div>
              </div>
              {!editingName && <button className="btn btn-ghost btn-sm" onClick={() => setEditingName(true)}>Edit</button>}
            </div>

            {/* Read-only fields */}
            {[
              { icon: <Mail size={16} />, label: 'Email', value: user?.email },
              { icon: <Hash size={16} />, label: 'Global Alias', value: `@${user?.globalAlias}` },
              { icon: <Award size={16} />, label: 'Trust Score', value: String(user?.trustScore || 0), color: 'var(--accent-secondary)' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>{item.label}</div>
                  <div style={{ fontWeight: 600, color: (item as any).color || 'var(--text-primary)', marginTop: 2 }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* About */}
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <h3 style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-4)' }}><Info size={16} /> About Global Connect</h3>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            Global Connect is a trust-based hiring platform that connects verified candidates with top companies through skill assessments, manager endorsements, and transparent career progression.
          </p>
          <div style={{ marginTop: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
            <Globe size={14} /> Candidate Portal · v1.0.0
          </div>
        </div>

        {/* Sign Out */}
        <button className="btn btn-danger" onClick={logout} style={{ width: '100%', height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </>
  );
}
