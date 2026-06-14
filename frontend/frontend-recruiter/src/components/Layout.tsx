import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Briefcase, Users, LogOut, Globe, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon"><Globe size={20} /></div>
          <span className="sidebar-logo-text">Global Connect</span>
        </div>
        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Recruiter</span>
          <NavLink to="/" end className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}><Briefcase className="sidebar-nav-icon" /> Requisitions</NavLink>
          <NavLink to="/talent-pool" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}><Users className="sidebar-nav-icon" /> Search Talent Pool</NavLink>
          <NavLink to="/connects" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}><MessageSquare className="sidebar-nav-icon" /> Connects</NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={logout} title="Sign out">
            <div className="sidebar-avatar">{user?.name?.charAt(0) || 'R'}</div>
            <div style={{ flex: 1, minWidth: 0 }}><div className="sidebar-user-name">{user?.name}</div><div className="sidebar-user-email">@{user?.recruiterAlias}</div></div>
            <LogOut size={16} style={{ color: 'var(--text-tertiary)' }} />
          </div>
        </div>
      </aside>
      <main className="app-main"><Outlet /></main>
    </div>
  );
}
