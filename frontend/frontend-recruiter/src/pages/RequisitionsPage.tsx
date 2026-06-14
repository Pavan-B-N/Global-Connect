import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, PlusCircle, Clock, MapPin, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';

export default function RequisitionsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'closed' ? 'closed' : 'active';

  const setTab = (tab: string) => {
    const p = new URLSearchParams(searchParams);
    if (tab === 'active') p.delete('tab'); else p.set('tab', tab);
    setSearchParams(p, { replace: true });
  };

  useEffect(() => {
    jobAPI.list().then((r: any) => {
      const data = r.data || [];
      data.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setJobs(data);
    }).catch(() => toast.error('Failed to load requisitions')).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  const activeJobs = jobs.filter(j => j.status === 'active');
  const closedJobs = jobs.filter(j => j.status !== 'active');
  const filtered = activeTab === 'active' ? activeJobs : closedJobs;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <h1 className="header-title">Requisitions</h1>
        </div>
        <div className="header-right">
          <Link to="/requisitions/new" className="btn btn-primary"><PlusCircle size={16} /> New Requisition</Link>
        </div>
      </header>

      <div className="ap-tabs">
        <button className={`ap-tab ${activeTab === 'active' ? 'active' : ''}`} onClick={() => setTab('active')}>
          <Briefcase size={13} /> <span>Active</span> <span className="ap-tab-count">{activeJobs.length}</span>
        </button>
        <button className={`ap-tab ${activeTab === 'closed' ? 'active' : ''}`} onClick={() => setTab('closed')}>
          <Briefcase size={13} /> <span>Closed</span> <span className="ap-tab-count">{closedJobs.length}</span>
        </button>
      </div>

      <div className="app-content page-enter">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Briefcase size={28} /></div>
            <div className="empty-state-title">{activeTab === 'active' ? 'No active requisitions' : 'No closed requisitions'}</div>
            {activeTab === 'active' && <>
              <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>Post your first requisition to start hiring</p>
              <Link to="/requisitions/new" className="btn btn-primary"><PlusCircle size={16} /> New Requisition</Link>
            </>}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {filtered.map(job => (
              <Link key={job._id} to={`/requisitions/${job._id}`} className="card" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                      <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>{job.title}</h3>
                      <span className="badge badge-blue">{job.jobType}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
                      {job.location && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {job.location}</span>}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {job.experienceMin}–{job.experienceMax} yrs</span>
                      {(job.salaryMin > 0 || job.salaryMax > 0) && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><DollarSign size={12} /> {job.salaryMin?.toLocaleString()}–{job.salaryMax?.toLocaleString()} {job.salaryCurrency}</span>}
                    </div>
                    <div className="skill-chips">
                      {job.requiredSkills?.slice(0, 6).map((s: string) => <span key={s} className="skill-chip">{s}</span>)}
                      {job.requiredSkills?.length > 6 && <span className="skill-chip" style={{ opacity: 0.6 }}>+{job.requiredSkills.length - 6}</span>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{new Date(job.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
