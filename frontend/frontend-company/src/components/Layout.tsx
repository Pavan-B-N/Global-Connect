import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { UserPlus, Building2, LogOut, Globe, UsersRound, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const active = (prefix: string) => loc.pathname === prefix || loc.pathname.startsWith(prefix + '/') ? 'sidebar-nav-item active' : 'sidebar-nav-item';

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-logo"><div className="sidebar-logo-icon"><Globe size={20} /></div><span className="sidebar-logo-text">Global Connect</span></div>
        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Company</span>
          <NavLink to="/profile" className={active('/profile')}><Building2 className="sidebar-nav-icon" /> Company Profile</NavLink>
          <NavLink to="/employees" className={active('/employees')}><Users className="sidebar-nav-icon" /> Employees</NavLink>
          <NavLink to="/teams" className={active('/teams')}><UsersRound className="sidebar-nav-icon" /> Teams</NavLink>
          <NavLink to="/recruiters" className={active('/recruiters')}><UserPlus className="sidebar-nav-icon" /> Recruiters</NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={logout} title="Sign out">
            <div className="sidebar-avatar">{user?.name?.charAt(0) || 'C'}</div>
            <div style={{ flex: 1, minWidth: 0 }}><div className="sidebar-user-name">{user?.name}</div><div className="sidebar-user-email">@{user?.companyAlias}</div></div>
            <LogOut size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}
