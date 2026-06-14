import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Briefcase, User, FileText, MessageSquare, LogOut, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon"><Globe size={20} /></div>
          <span className="sidebar-logo-text">Global Connect</span>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Main</span>
          <NavLink to="/" end className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <Briefcase className="sidebar-nav-icon" /> Jobs
          </NavLink>
          <NavLink to="/applications" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <FileText className="sidebar-nav-icon" /> My Applications
          </NavLink>

          <span className="sidebar-section-label">Account</span>
          <NavLink to="/profile" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <User className="sidebar-nav-icon" /> Profile
          </NavLink>
          <NavLink to="/connects" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <MessageSquare className="sidebar-nav-icon" /> Connects
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={logout} title="Sign out">
            <div className="sidebar-avatar">{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-email">{user?.email}</div>
            </div>
            <LogOut size={16} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          </div>
        </div>
      </aside>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
