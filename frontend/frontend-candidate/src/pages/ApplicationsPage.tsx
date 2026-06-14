import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Clock, CheckCircle, XCircle, Send, Briefcase, Building2, MapPin, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';

interface AppItem { _id: string; resumeScore: number; matchedSkills: string[]; missingSkills: string[]; status: string; createdAt: string; job?: any; }

const statusConfig: Record<string, { label: string; color: string; icon: any; border: string; bg: string }> = {
  submitted:    { label: 'Submitted',    color: 'var(--accent-primary)', icon: Send,        border: 'var(--accent-primary)', bg: 'var(--accent-subtle)' },
  shortlisted:  { label: 'Shortlisted',  color: 'var(--info)',           icon: CheckCircle, border: 'var(--info)',           bg: 'var(--info-bg)' },
  interviewing: { label: 'Interviewing', color: 'var(--warning)',        icon: Clock,       border: 'var(--warning)',        bg: 'var(--warning-bg)' },
  hired:        { label: 'Hired',        color: 'var(--success)',        icon: CheckCircle, border: 'var(--success)',        bg: 'var(--success-bg)' },
  rejected:     { label: 'Rejected',     color: 'var(--error)',          icon: XCircle,     border: 'var(--error)',          bg: 'var(--error-bg)' },
  closed:       { label: 'Closed',       color: 'var(--text-muted)',     icon: XCircle,     border: 'var(--border)',         bg: 'var(--bg-tertiary)' },
};

const tabs = ['submitted', 'shortlisted', 'interviewing', 'hired', 'rejected', 'closed'] as const;
const PAGE_SIZE = 20;

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [applications, setApplications] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const activeTab = searchParams.get('filter') || 'submitted';
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const handleTabSwitch = (tab: string) => {
    if (tab === activeTab) return;
    const p = new URLSearchParams(searchParams);
    if (tab === 'all') p.delete('filter'); else p.set('filter', tab);
    setSearchParams(p, { replace: true });
    setApplications([]);
  };

  // Fetch stats on mount
  useEffect(() => {
    jobAPI.myApplicationsStats()
      .then((res: any) => setCounts(res.data || {}))
      .catch(() => {});
  }, []);

  // Fetch applications when tab changes
  const fetchPage = useCallback(async (tab: string, pg: number, append = false) => {
    if (pg === 1) setLoading(true); else setLoadingMore(true);
    try {
      const params: any = { page: pg, limit: PAGE_SIZE };
      if (tab !== 'all') params.status = tab;
      const res: any = await jobAPI.myApplications(params);
      const items = res.data || [];
      const pagination = res.pagination || {};
      setApplications(prev => append ? [...prev, ...items] : items);
      setHasMore(pg < (pagination.totalPages || 1));
      setPage(pg);
    } catch { toast.error('Failed to load applications'); }
    finally { setLoading(false); setLoadingMore(false); }
  }, []);

  useEffect(() => { fetchPage(activeTab, 1); }, [activeTab, fetchPage]);

  // Scroll-based lazy loading
  const handleScroll = useCallback(() => {
    if (!listRef.current || loadingMore || !hasMore) return;
    const el = listRef.current;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
      fetchPage(activeTab, page + 1, true);
    }
  }, [loadingMore, hasMore, activeTab, page, fetchPage]);

  const totalCount = counts.total || 0;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">My Applications</h1></div>
        <div className="header-right"><span className="badge" style={{ background: 'var(--accent-subtle)', color: 'var(--accent-primary)', border: '1px solid var(--border-accent)' }}>{totalCount} total</span></div>
      </header>

      {/* Status tabs */}
      <div className="ap-tabs">
        {tabs.map(tab => {
          const count = tab === 'all' ? totalCount : (counts[tab] || 0);
          const cfg = tab !== 'all' ? statusConfig[tab] : null;
          return (
            <button key={tab} className={`ap-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => handleTabSwitch(tab)}>
              {cfg && <cfg.icon size={13} />}
              <span>{tab === 'all' ? 'All' : cfg?.label}</span>
              <span className="ap-tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="app-content page-enter" ref={listRef} onScroll={handleScroll} style={{ overflowY: 'auto' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}><div className="spinner" /></div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FileText size={28} /></div>
            <div className="empty-state-title">{activeTab === 'all' ? 'No applications yet' : `No ${activeTab} applications`}</div>
            <p className="empty-state-desc">{activeTab === 'all' ? 'Browse jobs and apply to get started!' : 'Check other tabs or apply to more jobs.'}</p>
          </div>
        ) : (
          <div className="jb-list">
            {applications.map(app => {
              const cfg = statusConfig[app.status] || statusConfig.submitted;
              const Icon = cfg.icon;
              const job = app.job;
              return (
                <div key={app._id} className="jb-card" style={{ borderLeftColor: cfg.border }}
                     onClick={() => navigate(`/applications/${app._id}`)}>
                  <div className="jb-card-body">
                    <div className="jb-card-top">
                      <h3 className="jb-card-title">{job?.title || 'Unknown Job'}</h3>
                      {job?.companyName && <span className="jb-card-company">@ {job.companyName}</span>}
                    </div>
                    {job?.requiredSkills?.length > 0 && (
                      <div className="jb-card-skills">
                        {job.requiredSkills.slice(0, 5).map((s: string) => (
                          <span key={s} className="skill-chip">{s}</span>
                        ))}
                        {job.requiredSkills.length > 5 && <span className="jb-more">+{job.requiredSkills.length - 5}</span>}
                      </div>
                    )}
                    <div className="jb-card-meta">
                      {job?.experienceMin != null && <span><Clock size={11} /> {job.experienceMin}–{job.experienceMax} yrs</span>}
                      {job?.location && <span><MapPin size={11} /> {job.location}</span>}
                      {job?.jobType && <span>{job.jobType}</span>}
                      {job?.salaryMin && <span><DollarSign size={11} /> {job.salaryCurrency || 'USD'} {job.salaryMin?.toLocaleString()}{job.salaryMax ? `–${job.salaryMax.toLocaleString()}` : ''}</span>}
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Applied {new Date(app.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="jb-card-right" onClick={e => e.stopPropagation()}>
                    <span className="ap-status-badge" style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}>
                      <Icon size={11} /> {cfg.label}
                    </span>
                  </div>
                </div>
              );
            })}
            {loadingMore && <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}><div className="spinner" /></div>}
          </div>
        )}
      </div>
    </>
  );
}
