import { Outlet } from 'react-router-dom';
import { Building2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon"><ShieldCheck size={20} /></div>
          <div>
            <span className="sidebar-logo-text">Admin Portal</span>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, letterSpacing: '0.04em' }}>Global Connect</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Management</div>
          <a href="/" className="sidebar-nav-item active">
            <Building2 size={18} className="sidebar-nav-icon" />
            <span>Companies</span>
          </a>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{(user?.name || 'A')[0].toUpperCase()}</div>
            <div>
              <div className="sidebar-user-name">{user?.name || 'Admin'}</div>
              <div className="sidebar-user-email">{user?.email || 'Platform Admin'}</div>
            </div>
          </div>
          <button className="sidebar-logout-btn" onClick={logout}><LogOut size={16} /> Sign Out</button>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}
