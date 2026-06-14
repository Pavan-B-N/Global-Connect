import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Users, FileText, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { jobAPI, profileAPI } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobAPI.list().then((r: any) => setJobs(r.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  const myJobs = jobs.filter((j: any) => j.postedByRecruiterId || j.companyId === user?.companyId);

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Recruiter Dashboard</h1></div><div className="header-right"><span className="badge badge-purple">@{user?.recruiterAlias}</span></div></header>
      <div className="app-content page-enter">
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Welcome, {user?.name?.split(' ')[0] || 'Recruiter'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Your hiring pipeline at a glance</p>
        </div>
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-icon purple"><Briefcase size={22} /></div><div><div className="stat-label">Posted Jobs</div><div className="stat-value">{myJobs.length}</div></div></div>
          <div className="stat-card"><div className="stat-icon blue"><FileText size={22} /></div><div><div className="stat-label">Total Openings</div><div className="stat-value">{jobs.length}</div></div></div>
          <div className="stat-card"><div className="stat-icon green"><Users size={22} /></div><div><div className="stat-label">Talent Pool</div><div className="stat-value">Search</div></div></div>
          <div className="stat-card"><div className="stat-icon orange"><TrendingUp size={22} /></div><div><div className="stat-label">Pipeline</div><div className="stat-value">Active</div></div></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Quick Actions</span></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-primary" onClick={() => navigate('/post-job')} style={{ justifyContent: 'flex-start' }}>+ Post New Job</button>
              <button className="btn btn-secondary" onClick={() => navigate('/candidates')} style={{ justifyContent: 'flex-start' }}>Search Candidates</button>
              <button className="btn btn-secondary" onClick={() => navigate('/jobs')} style={{ justifyContent: 'flex-start' }}>View Applications</button>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Recent Jobs</span></div>
            {myJobs.slice(0, 5).map((j: any) => (
              <div key={j._id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 'var(--text-sm)' }}>
                <div style={{ fontWeight: 600 }}>{j.title}</div>
                <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>{j.requiredSkills?.slice(0, 3).join(', ')}</div>
              </div>
            ))}
            {myJobs.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>No jobs posted yet</p>}
          </div>
        </div>
      </div>
    </>
  );
}
