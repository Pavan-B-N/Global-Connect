import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, FileText, Star, Eye, TrendingUp, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { jobAPI } from '../services/api';

interface JobItem { _id: string; title: string; companyId: string; requiredSkills: string[]; experienceMin: number; experienceMax: number; }
interface AppItem { _id: string; resumeScore: number; status: string; job?: JobItem | null; createdAt: string; }

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jobAPI.list().catch(() => ({ data: [] })),
      jobAPI.myApplications().catch(() => ({ data: [] })),
    ]).then(([jobRes, appRes]: any[]) => {
      setJobs(jobRes.data || []);
      setApplications(appRes.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  const appliedCount = applications.length;
  const shortlisted = applications.filter(a => a.status === 'shortlisted' || a.status === 'hired').length;
  const avgScore = appliedCount ? Math.round(applications.reduce((sum, a) => sum + a.resumeScore, 0) / appliedCount) : 0;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Dashboard</h1></div>
        <div className="header-right">
          <span className="badge badge-green">{user?.isOpenToWork ? 'Open to Work' : 'Not Looking'}</span>
        </div>
      </header>
      <div className="app-content page-enter">
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Welcome back, {user?.name?.split(' ')[0]}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>Here's your career overview</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple"><Briefcase size={22} /></div>
            <div><div className="stat-label">Active Jobs</div><div className="stat-value">{jobs.length}</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue"><FileText size={22} /></div>
            <div><div className="stat-label">Applications</div><div className="stat-value">{appliedCount}</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><Award size={22} /></div>
            <div><div className="stat-label">Shortlisted</div><div className="stat-value">{shortlisted}</div></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><Star size={22} /></div>
            <div><div className="stat-label">Trust Score</div><div className="stat-value">{user?.trustScore || 0}</div></div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><TrendingUp size={16} /> Skill Match</span>
            </div>
            <div className="skill-chips">
              {(user?.skills || []).map(s => <span key={s} className="skill-chip">{s}</span>)}
              {(!user?.skills || user.skills.length === 0) && <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>No skills added yet</span>}
            </div>
            <div style={{ marginTop: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>
              {user?.experienceYears || 0} years experience • {user?.skills?.length || 0} skills tracked
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Eye size={16} /> Recent Applications</span>
              {appliedCount > 0 && <button className="btn btn-ghost btn-sm" onClick={() => navigate('/applications')}>View All</button>}
            </div>
            {applications.slice(0, 4).map(app => (
              <div key={app._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{app.job?.title || 'Job'}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>Score: {app.resumeScore}%</div>
                </div>
                <span className={`badge ${app.status === 'shortlisted' || app.status === 'hired' ? 'badge-green' : app.status === 'rejected' ? 'badge-red' : 'badge-orange'}`}>{app.status}</span>
              </div>
            ))}
            {appliedCount === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-4) 0' }}>No applications yet. Browse jobs to get started!</div>}
          </div>
        </div>

        {jobs.length > 0 && (
          <div className="card" style={{ marginTop: 'var(--space-5)' }}>
            <div className="card-header">
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Briefcase size={16} /> Recommended Jobs</span>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/jobs')}>Browse All</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-3)' }}>
              {jobs.slice(0, 3).map(job => (
                <div key={job._id} style={{ padding: 'var(--space-4)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.15s' }} onClick={() => navigate(`/jobs`)}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 4 }}>{job.title}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginBottom: 8 }}>{job.experienceMin}–{job.experienceMax} years</div>
                  <div className="skill-chips">{job.requiredSkills.slice(0, 3).map(s => <span key={s} className="skill-chip">{s}</span>)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
