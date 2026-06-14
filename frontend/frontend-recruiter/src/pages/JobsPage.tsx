import React, { useEffect, useState } from 'react';
import { Briefcase, ChevronDown, ChevronUp, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';

export default function JobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { jobAPI.list().then((r: any) => setJobs(r.data || [])).catch(() => {}).finally(() => setLoading(false)); }, []);

  const toggleExpand = async (jobId: string) => {
    if (expanded === jobId) { setExpanded(null); return; }
    setExpanded(jobId);
    try { const r: any = await jobAPI.applications(jobId); setApps(r.data || []); } catch { setApps([]); }
  };

  const updateStatus = async (jobId: string, appId: string, status: string) => {
    try {
      await jobAPI.updateAppStatus(jobId, appId, status);
      setApps(prev => prev.map(a => a._id === appId ? { ...a, status } : a));
      toast.success(`Application ${status}`);
    } catch (err: any) { toast.error(err.message); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Jobs & Applications</h1></div><div className="header-right"><span className="badge badge-purple">{jobs.length} jobs</span></div></header>
      <div className="app-content page-enter">
        {jobs.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon"><Briefcase size={28} /></div><div className="empty-state-title">No jobs yet</div></div>
        ) : (
          <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            {jobs.map(job => (
              <div key={job._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => toggleExpand(job._id)}>
                  <div>
                    <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>{job.title}</h3>
                    <div className="skill-chips" style={{ marginTop: 6 }}>{job.requiredSkills?.slice(0, 4).map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div>
                  </div>
                  {expanded === job._id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
                {expanded === job._id && (
                  <div style={{ marginTop: 'var(--space-4)', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-4)' }}>
                    <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>Applications ({apps.length})</h4>
                    {apps.length === 0 ? <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>No applications received yet</p> : (
                      <table className="data-table">
                        <thead><tr><th>Candidate</th><th>Score</th><th>Matched</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                          {apps.map((a: any) => (
                            <tr key={a._id}>
                              <td style={{ fontWeight: 500 }}>{a.candidateId}</td>
                              <td><span style={{ fontWeight: 700, color: a.resumeScore >= 85 ? 'var(--success)' : 'var(--warning)' }}>{a.resumeScore}%</span></td>
                              <td><div className="skill-chips">{a.matchedSkills?.slice(0,3).map((s: string) => <span key={s} className="skill-chip" style={{ fontSize: 10 }}>{s}</span>)}</div></td>
                              <td><span className={`badge ${a.status === 'shortlisted' || a.status === 'hired' ? 'badge-green' : a.status === 'rejected' ? 'badge-red' : 'badge-orange'}`}>{a.status}</span></td>
                              <td style={{ display: 'flex', gap: 4 }}>
                                {a.status === 'pending' && <>
                                  <button className="btn btn-sm btn-ghost" style={{ color: 'var(--success)' }} onClick={() => updateStatus(job._id, a._id, 'shortlisted')} title="Shortlist"><CheckCircle size={14} /></button>
                                  <button className="btn btn-sm btn-ghost" style={{ color: 'var(--error)' }} onClick={() => updateStatus(job._id, a._id, 'rejected')} title="Reject"><XCircle size={14} /></button>
                                </>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
