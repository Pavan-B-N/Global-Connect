import { User, Mail, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Settings</h1></div>
      </header>
      <div className="app-content page-enter">
        <div className="profile-card" style={{ maxWidth: 600 }}>
          <div className="profile-banner"><div className="profile-banner-pattern" /></div>
          <div className="profile-main">
            <div className="profile-avatar">
              <div className="profile-avatar-inner"><User size={40} /></div>
            </div>
            <div className="profile-top">
              <div className="profile-identity">
                <h2 className="profile-name">{user?.name || 'Admin User'}</h2>
                <p className="profile-headline">Platform Administrator</p>
              </div>
            </div>

            <div className="profile-section" style={{ marginTop: 'var(--space-5)' }}>
              <h3 className="profile-section-title"><User size={16} /> Account Details</h3>
              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <div className="profile-info-icon"><User size={16} /></div>
                  <div><span className="profile-info-label">Full Name</span><span className="profile-info-value">{user?.name || '—'}</span></div>
                </div>
                <div className="profile-info-item">
                  <div className="profile-info-icon"><Mail size={16} /></div>
                  <div><span className="profile-info-label">Email Address</span><span className="profile-info-value">{user?.email || '—'}</span></div>
                </div>
                <div className="profile-info-item">
                  <div className="profile-info-icon"><Shield size={16} /></div>
                  <div><span className="profile-info-label">Role</span><span className="profile-info-value" style={{ textTransform: 'capitalize' }}>{user?.role || 'admin'}</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
