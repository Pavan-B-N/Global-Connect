import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Users, UserPlus, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { companyAPI } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { companyAPI.profile().then((r: any) => setProfile(r.data)).catch(() => {}).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  const company = profile?.company;
  const jobs = profile?.jobs || [];
  const recruiters = profile?.recruiters || [];

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Company Dashboard</h1></div><div className="header-right"><span className="badge badge-purple">@{user?.companyAlias}</span></div></header>
      <div className="app-content page-enter">
        <div style={{ marginBottom: 'var(--space-6)' }}><h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Welcome, {user?.name}</h2><p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Your company overview</p></div>
        <div className="stats-grid">
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => nav('/profile')}><div className="stat-icon purple"><Building2 size={22} /></div><div><div className="stat-label">Branches</div><div className="stat-value">{company?.branches?.length || 0}</div></div></div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => nav('/teams')}><div className="stat-icon blue"><Users size={22} /></div><div><div className="stat-label">Teams</div><div className="stat-value">{company?.teams?.length || 0}</div></div></div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => nav('/recruiters')}><div className="stat-icon green"><UserPlus size={22} /></div><div><div className="stat-label">Recruiters</div><div className="stat-value">{recruiters.length}</div></div></div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => nav('/jobs')}><div className="stat-icon orange"><Briefcase size={22} /></div><div><div className="stat-label">Active Jobs</div><div className="stat-value">{jobs.length}</div></div></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Quick Actions</span></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-primary" onClick={() => nav('/profile')}>View Company Profile</button>
              <button className="btn btn-secondary" onClick={() => nav('/recruiters')}>Manage Recruiters</button>
              <button className="btn btn-secondary" onClick={() => nav('/teams')}>Manage Teams</button>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Recent Jobs</span><button className="btn btn-ghost btn-sm" onClick={() => nav('/jobs')}>View All →</button></div>
            {jobs.slice(0, 5).map((j: any) => (
              <div key={j._id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 'var(--text-sm)', cursor: 'pointer' }} onClick={() => nav('/jobs')}><div style={{ fontWeight: 600 }}>{j.title}</div><div className="skill-chips" style={{ marginTop: 4 }}>{j.requiredSkills?.slice(0, 3).map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div></div>
            ))}
            {jobs.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>No jobs posted yet</p>}
          </div>
        </div>
      </div>
    </>
  );
}
