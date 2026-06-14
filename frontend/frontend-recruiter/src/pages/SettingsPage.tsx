import React from 'react';
import { Shield, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Settings</h1></div></header>
      <div className="app-content page-enter">
        <div style={{ maxWidth: 600 }}>
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-4)' }}><Shield size={16} /> Account</h3>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {[['Name', user?.name], ['Alias', `@${user?.recruiterAlias}`], ['Company', user?.companyAlias || user?.companyId]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}><span>{k}</span><span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v}</span></div>
              ))}
            </div>
          </div>
          <button className="btn btn-danger" onClick={logout} style={{ width: '100%' }}>Sign Out</button>
        </div>
      </div>
    </>
  );
}
