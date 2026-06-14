import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Clock, MapPin, DollarSign, Power, Zap, AlertTriangle,
  Briefcase, FileText, Users, Eye, UserCheck, UserX, Award, Calendar,
  Hash, ChevronRight, Mic, Pencil, Save, X, Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI, atsAPI } from '../services/api';

/* ── Markdown renderer ── */
function renderMarkdown(md: string): string {
  let html = md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>');
  html = html.replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');
  html = html.replace(/\n{2,}/g, '</p><p>');
  html = '<p>' + html + '</p>';
  html = html.replace(/<p>\s*<(h[123]|ul|blockquote)/g, '<$1');
  html = html.replace(/<\/(h[123]|ul|blockquote)>\s*<\/p>/g, '</$1>');
  html = html.replace(/<p>\s*<\/p>/g, '');
  return html;
}

/* ── Application status config ── */
const STATUS_CFG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  submitted:   { label: 'New',           color: 'var(--warning)', bg: 'var(--warning-bg)', icon: <Clock size={12} /> },
  pending:     { label: 'Pending',      color: 'var(--warning)', bg: 'var(--warning-bg)', icon: <Clock size={12} /> },
  reviewing:   { label: 'Reviewing',    color: 'var(--info)',    bg: 'var(--info-bg)',    icon: <Eye size={12} /> },
  shortlisted: { label: 'Shortlisted',  color: 'var(--success)', bg: 'var(--success-bg)', icon: <UserCheck size={12} /> },
  interviewing:{ label: 'Interviewing', color: '#8b5cf6',        bg: 'rgba(139,92,246,0.1)', icon: <Mic size={12} /> },
  hired:       { label: 'Hired',        color: '#a78bfa',        bg: 'rgba(167,139,250,0.1)', icon: <Award size={12} /> },
  rejected:    { label: 'Rejected',     color: 'var(--error)',   bg: 'var(--error-bg)',   icon: <UserX size={12} /> },
};

/* ── Application sub-tabs ── */
const APP_TABS: { key: string; label: string; color: string }[] = [
  { key: 'submitted',    label: 'New',              color: 'var(--warning)' },
  { key: 'shortlisted',  label: 'Shortlisted by ATS', color: 'var(--success)' },
  { key: 'interviewing', label: 'Interviewing',     color: '#8b5cf6' },
  { key: 'hired',        label: 'Hired',            color: '#a78bfa' },
  { key: 'rejected',     label: 'Rejected',         color: 'var(--error)' },
];

/* ── Score bar ── */
function ScoreBar({ score }: { score: number }) {
  const color = score >= 85 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--error)';
  return (
    <div className="req-score-bar-wrap">
      <div className="req-score-bar-track">
        <div className="req-score-bar-fill" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="req-score-bar-label" style={{ color }}>{score}%</span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════ */
export default function RequisitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [job, setJob] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [appCounts, setAppCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [appsLoading, setAppsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [appPage, setAppPage] = useState(1);
  const [appHasMore, setAppHasMore] = useState(false);
  const appListRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 20;

  /* ── Edit mode state ── */
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');

  const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'remote'] as const;
  const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'] as const;

  /* ── ATS state ── */
  const [atsRunning, setAtsRunning] = useState(false);
  const [atsProgress, setAtsProgress] = useState<{ processed: number; total: number; results: any[] } | null>(null);
  const atsEventSourceRef = useRef<EventSource | null>(null);

  const startEdit = () => {
    const locParts = (job.location || '').split(',').map((s: string) => s.trim());
    setEditForm({
      title: job.title || '',
      description: job.description || '',
      jobType: job.jobType || 'full-time',
      experienceMin: job.experienceMin ?? 0,
      experienceMax: job.experienceMax ?? 10,
      salaryMin: job.salaryMin || '',
      salaryMax: job.salaryMax || '',
      salaryCurrency: job.salaryCurrency || 'USD',
      locationCity: locParts[0] || '',
      locationState: locParts[1] || '',
      locationCountry: locParts[2] || '',
    });
    setEditSkills([...(job.requiredSkills || [])]);
    setSkillInput('');
    setEditing(true);
  };

  const cancelEdit = () => { setEditing(false); };

  const addSkill = (raw: string) => {
    const items = raw.split(',').map(s => s.trim().toLowerCase()).filter(s => s && !editSkills.includes(s));
    if (items.length) setEditSkills(prev => [...prev, ...items]);
    setSkillInput('');
  };

  const saveEdit = async () => {
    if (!editForm.title.trim()) { toast.error('Title is required'); return; }
    if (!editForm.description.trim()) { toast.error('Description is required'); return; }
    setSaving(true);
    try {
      const res: any = await jobAPI.update(job._id, {
        title: editForm.title,
        description: editForm.description,
        requiredSkills: editSkills,
        experienceMin: editForm.experienceMin,
        experienceMax: editForm.experienceMax,
        jobType: editForm.jobType,
        salaryMin: editForm.salaryMin ? +editForm.salaryMin : 0,
        salaryMax: editForm.salaryMax ? +editForm.salaryMax : 0,
        salaryCurrency: editForm.salaryCurrency,
        location: [editForm.locationCity, editForm.locationState, editForm.locationCountry].filter(Boolean).join(', '),
      });
      setJob(res.data);
      setEditing(false);
      toast.success('Job details updated');
    } catch (err: any) { toast.error(err.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  /* ── Route-synced tabs ── */
  const mainTab: 'jd' | 'applications' = searchParams.get('tab') === 'applications' ? 'applications' : 'jd';

  /* ── Run ATS ── */
  const handleRunATS = async () => {
    if (!id || atsRunning) return;
    setAtsRunning(true);
    setAtsProgress({ processed: 0, total: 0, results: [] });
    try {
      const res: any = await atsAPI.runATS(id);
      const { runId, totalApplications } = res.data;
      setAtsProgress({ processed: 0, total: totalApplications, results: [] });

      // Open SSE stream
      const token = localStorage.getItem('gc_recruiter_token');
      const url = atsAPI.streamUrl(runId) + (token ? `?token=${encodeURIComponent(token)}` : '');
      const es = new EventSource(url);
      atsEventSourceRef.current = es;

      es.addEventListener('progress', (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        setAtsProgress(prev => ({
          processed: data.processed,
          total: data.total,
          results: [...(prev?.results || []), data.result],
        }));
      });

      es.addEventListener('completed', () => {
        setAtsRunning(false);
        es.close();
        atsEventSourceRef.current = null;
        toast.success('ATS screening completed');
        // Refresh applications and stats
        fetchApps(appTab, 1);
        jobAPI.applicationsStats(id).then((r: any) => setAppCounts(r.data || {})).catch(() => {});
      });

      es.addEventListener('error', () => {
        setAtsRunning(false);
        es.close();
        atsEventSourceRef.current = null;
        toast.error('ATS stream disconnected');
      });

      es.addEventListener('done', () => {
        es.close();
        atsEventSourceRef.current = null;
      });
    } catch (err: any) {
      setAtsRunning(false);
      setAtsProgress(null);
      toast.error(err.message || 'Failed to start ATS');
    }
  };

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => { atsEventSourceRef.current?.close(); };
  }, []);
  const appTab: string = searchParams.get('filter') || 'submitted';

  const setMainTab = (tab: 'jd' | 'applications') => {
    const p = new URLSearchParams(searchParams);
    if (tab === 'jd') { p.delete('tab'); p.delete('filter'); } else { p.set('tab', 'applications'); }
    setSearchParams(p, { replace: true });
  };
  const setAppTab = (filter: string) => {
    const p = new URLSearchParams(searchParams);
    p.set('tab', 'applications');
    if (filter === 'all') { p.delete('filter'); } else { p.set('filter', filter); }
    setSearchParams(p, { replace: true });
  };

  useEffect(() => {
    if (!id) return;
    Promise.all([
      jobAPI.getById(id).then((r: any) => setJob(r.data)).catch(() => toast.error('Failed to load requisition')),
      jobAPI.applicationsStats(id).then((r: any) => setAppCounts(r.data || {})).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [id]);

  // Fetch applications when app tab changes
  const fetchApps = useCallback(async (status: string, pg: number, append = false) => {
    if (!id) return;
    if (pg === 1) setAppsLoading(true); else setLoadingMore(true);
    try {
      const params: any = { page: pg, limit: PAGE_SIZE };
      if (status !== 'all') params.status = status;
      const res: any = await jobAPI.applications(id, params);
      const items = res.data || [];
      const pagination = res.pagination || {};
      setApps(prev => append ? [...prev, ...items] : items);
      setAppHasMore(pg < (pagination.totalPages || 1));
      setAppPage(pg);
    } catch { setApps([]); }
    finally { setAppsLoading(false); setLoadingMore(false); }
  }, [id]);

  // Re-fetch when switching to applications tab or changing filter
  useEffect(() => {
    if (mainTab === 'applications' && id) {
      setApps([]);
      fetchApps(appTab, 1);
    }
  }, [mainTab, appTab, id, fetchApps]);

  const toggleStatus = async () => {
    if (!job) return;
    setToggling(true);
    try {
      const newStatus = job.status === 'active' ? 'closed' : 'active';
      await jobAPI.toggleStatus(job._id, newStatus);
      setJob((p: any) => ({ ...p, status: newStatus, isActive: newStatus === 'active' }));
      toast.success(`Requisition ${newStatus === 'active' ? 'activated' : 'closed'}`);
    } catch (err: any) { toast.error(err.message); }
    finally { setToggling(false); }
  };

  const updateAppStatus = async (appId: string, status: string) => {
    if (!id) return;
    try {
      await jobAPI.updateAppStatus(id, appId, status);
      setApps(prev => prev.map(a => a._id === appId ? { ...a, status } : a));
      // Refresh stats
      jobAPI.applicationsStats(id).then((r: any) => setAppCounts(r.data || {})).catch(() => {});
      toast.success(`Application ${status}`);
    } catch (err: any) { toast.error(err.message); }
  };

  // Scroll-based lazy loading for applications
  const handleAppScroll = useCallback(() => {
    if (!appListRef.current || loadingMore || !appHasMore) return;
    const el = appListRef.current;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
      fetchApps(appTab, appPage + 1, true);
    }
  }, [loadingMore, appHasMore, appTab, appPage, fetchApps]);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!job) return <div className="app-content"><div className="empty-state"><div className="empty-state-title">Requisition not found</div></div></div>;

  const daysSincePosted = Math.floor((Date.now() - new Date(job.createdAt).getTime()) / 86400000);

  return (
    <>
      {/* ── Close / Reactivate modal ── */}
      {showCloseConfirm && (
        <div className="req-modal-overlay" onClick={() => setShowCloseConfirm(false)}>
          <div className="req-modal" onClick={e => e.stopPropagation()}>
            <div className="req-modal-icon" style={{ background: job.status === 'active' ? 'var(--error-bg)' : 'var(--success-bg)' }}>
              {job.status === 'active' ? <AlertTriangle size={22} style={{ color: 'var(--error)' }} /> : <Power size={22} style={{ color: 'var(--success)' }} />}
            </div>
            <h3 className="req-modal-title">{job.status === 'active' ? 'Close this Requisition?' : 'Reactivate this Requisition?'}</h3>
            <p className="req-modal-desc">
              {job.status === 'active'
                ? 'Closing will stop accepting new applications. You can reactivate it later.'
                : 'This will make the requisition visible and open for new applications again.'}
            </p>
            <div className="req-modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowCloseConfirm(false)}>Cancel</button>
              <button className={`btn ${job.status === 'active' ? 'btn-danger' : 'btn-primary'}`} disabled={toggling} onClick={async () => { await toggleStatus(); setShowCloseConfirm(false); }}>
                {toggling ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <><Power size={14} /> {job.status === 'active' ? 'Close Requisition' : 'Reactivate'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{job.title}</h1>
          <span className={`badge ${job.status === 'active' ? 'badge-green' : 'badge-red'}`}>{job.status}</span>
        </div>
        <div className="header-right" style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <button className={`btn-status-toggle ${job.status === 'active' ? 'close' : 'reactivate'}`} onClick={() => setShowCloseConfirm(true)} disabled={toggling}>
            <Power size={14} /><span>{job.status === 'active' ? 'Close' : 'Reactivate'}</span>
          </button>
        </div>
      </header>

      {/* ── Main Tabs ── */}
      <div className="req-main-tabs">
        <button className={`req-main-tab ${mainTab === 'jd' ? 'active' : ''}`} onClick={() => setMainTab('jd')}>
          <FileText size={15} /> Job Description
        </button>
        <button className={`req-main-tab ${mainTab === 'applications' ? 'active' : ''}`} onClick={() => setMainTab('applications')}>
          <Users size={15} /> Applications
          {(appCounts.total || 0) > 0 && <span className="req-main-tab-count">{appCounts.total}</span>}
        </button>
      </div>

      {/* ═══════ JD Tab Content ═══════ */}
      {mainTab === 'jd' && (
        <div className="req-tab-content">
          <div className="req-jd-panel">

            {/* Edit / Save / Cancel buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-4)', gap: 'var(--space-2)' }}>
              {!editing ? (
                <button className="btn btn-ghost btn-sm" onClick={startEdit}><Pencil size={14} /> Edit</button>
              ) : (<>
                <button className="btn btn-ghost btn-sm" onClick={cancelEdit} disabled={saving}><X size={14} /> Cancel</button>
                <button className="btn btn-primary btn-sm" onClick={saveEdit} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Save size={14} /> Save</>}
                </button>
              </>)}
            </div>

            {!editing ? (<>
              {/* ── View mode ── */}
              <div className="req-jd-title-card">
                <div className="req-jd-title-icon"><Briefcase size={20} /></div>
                <div>
                  <h2 className="req-jd-title">{job.title}</h2>
                  <div className="req-jd-subtitle">
                    {job.companyName && <span>{job.companyName}</span>}
                    {job.branchName && <><span className="req-jd-dot" /><span>{job.branchName}</span></>}
                    {job.location && <><span className="req-jd-dot" /><span><MapPin size={12} style={{ verticalAlign: -2 }} /> {job.location}</span></>}
                  </div>
                </div>
              </div>

              <div className="req-meta-grid">
                <div className="req-meta-item">
                  <div className="req-meta-icon"><Briefcase size={14} /></div>
                  <div><div className="req-meta-label">Type</div><div className="req-meta-value">{job.jobType?.replace('-', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</div></div>
                </div>
                <div className="req-meta-item">
                  <div className="req-meta-icon"><Clock size={14} /></div>
                  <div><div className="req-meta-label">Experience</div><div className="req-meta-value">{job.experienceMin}–{job.experienceMax} years</div></div>
                </div>
                {job.location && (
                  <div className="req-meta-item">
                    <div className="req-meta-icon"><MapPin size={14} /></div>
                    <div><div className="req-meta-label">Location</div><div className="req-meta-value">{job.location}</div></div>
                  </div>
                )}
                {job.branchName && (
                  <div className="req-meta-item">
                    <div className="req-meta-icon"><Building2 size={14} /></div>
                    <div><div className="req-meta-label">Branch</div><div className="req-meta-value">{job.branchName}</div></div>
                  </div>
                )}
                {(job.salaryMin > 0 || job.salaryMax > 0) && (
                  <div className="req-meta-item">
                    <div className="req-meta-icon"><DollarSign size={14} /></div>
                    <div><div className="req-meta-label">Compensation</div><div className="req-meta-value">{job.salaryMin?.toLocaleString()}–{job.salaryMax?.toLocaleString()} {job.salaryCurrency}</div></div>
                  </div>
                )}
                <div className="req-meta-item">
                  <div className="req-meta-icon"><Calendar size={14} /></div>
                  <div><div className="req-meta-label">Posted</div><div className="req-meta-value">{new Date(job.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ({daysSincePosted}d ago)</div></div>
                </div>
                <div className="req-meta-item">
                  <div className="req-meta-icon"><Users size={14} /></div>
                  <div><div className="req-meta-label">Applicants</div><div className="req-meta-value">{appCounts.total || 0} total</div></div>
                </div>
              </div>

              {job.requiredSkills?.length > 0 && (
                <div className="req-jd-section">
                  <div className="req-jd-section-label"><Hash size={12} /> Required Skills</div>
                  <div className="skill-chips">{job.requiredSkills.map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div>
                </div>
              )}

              <div className="req-jd-section">
                <div className="req-jd-section-label"><FileText size={12} /> Job Description</div>
                <div className="md-preview" style={{ border: 'none', padding: 0, background: 'transparent', height: 'auto', overflow: 'visible', minHeight: 'auto' }}>
                  {job.description ? <div dangerouslySetInnerHTML={{ __html: renderMarkdown(job.description) }} /> : <span className="md-preview-empty">No description provided.</span>}
                </div>
              </div>

              <div className="req-jd-footer">
                {job.recruiterName && <>Posted by <strong>{job.recruiterName}</strong></>}
                {job._id && <> &middot; ID: {job._id.slice(-8)}</>}
              </div>
            </>) : (<>
              {/* ── Edit mode ── */}
              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title} onChange={e => setEditForm((p: any) => ({ ...p, title: e.target.value }))} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Job Type</label>
                  <select className="form-input" value={editForm.jobType} onChange={e => setEditForm((p: any) => ({ ...p, jobType: e.target.value }))}>
                    {JOB_TYPES.map(t => <option key={t} value={t}>{t.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Location</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-3)' }}>
                    <input className="form-input" placeholder="City" value={editForm.locationCity} onChange={e => setEditForm((p: any) => ({ ...p, locationCity: e.target.value }))} />
                    <input className="form-input" placeholder="State" value={editForm.locationState} onChange={e => setEditForm((p: any) => ({ ...p, locationState: e.target.value }))} />
                    <input className="form-input" placeholder="Country" value={editForm.locationCountry} onChange={e => setEditForm((p: any) => ({ ...p, locationCountry: e.target.value }))} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Experience Min (years)</label>
                  <input type="number" className="form-input" min={0} value={editForm.experienceMin} onChange={e => setEditForm((p: any) => ({ ...p, experienceMin: +e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Experience Max (years)</label>
                  <input type="number" className="form-input" min={0} value={editForm.experienceMax} onChange={e => setEditForm((p: any) => ({ ...p, experienceMax: +e.target.value }))} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Salary Min</label>
                  <input type="number" className="form-input" value={editForm.salaryMin} onChange={e => setEditForm((p: any) => ({ ...p, salaryMin: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary Max</label>
                  <input type="number" className="form-input" value={editForm.salaryMax} onChange={e => setEditForm((p: any) => ({ ...p, salaryMax: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <select className="form-input" value={editForm.salaryCurrency} onChange={e => setEditForm((p: any) => ({ ...p, salaryCurrency: e.target.value }))}>
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">Required Skills</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                  {editSkills.map(s => (
                    <span key={s} className="skill-chip" style={{ cursor: 'pointer' }} onClick={() => setEditSkills(prev => prev.filter(x => x !== s))}>
                      {s} <X size={10} />
                    </span>
                  ))}
                </div>
                <input className="form-input" placeholder="Type skill and press Enter or comma" value={skillInput}
                  onChange={e => { if (e.target.value.includes(',')) addSkill(e.target.value); else setSkillInput(e.target.value); }}
                  onKeyDown={e => { if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) { e.preventDefault(); addSkill(skillInput); } }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description (Markdown)</label>
                <textarea className="form-input" rows={12} value={editForm.description}
                  onChange={e => setEditForm((p: any) => ({ ...p, description: e.target.value }))}
                  style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 'var(--text-sm)', resize: 'vertical' }}
                />
              </div>
            </>)}
          </div>
        </div>
      )}

      {/* ═══════ Applications Tab Content ═══════ */}
      {mainTab === 'applications' && (
        <div className="req-tab-content">
          <div className="req-apps-panel">

            {/* Sub-tab bar */}
            <div className="req-app-tabs">
              {APP_TABS.map(tab => {
                const count = tab.key === 'all' ? (appCounts.total || 0) : (appCounts[tab.key] || 0);
                const isActive = appTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    className={`req-app-tab ${isActive ? 'active' : ''}`}
                    style={isActive ? { color: tab.color, borderBottomColor: tab.color } : {}}
                    onClick={() => setAppTab(tab.key)}
                  >
                    {tab.label}
                    <span className="req-app-tab-count" style={isActive && tab.key !== 'all' ? { background: tab.color, color: '#fff' } : isActive ? { background: 'var(--accent-subtle)', color: 'var(--accent-primary)' } : {}}>{count}</span>
                  </button>
                );
              })}

              {/* Run ATS — visible in submitted tab */}
              {appTab === 'submitted' && (
                <div className="req-ats-spacer">
                  <button className="btn-ats" disabled={atsRunning} onClick={handleRunATS}>
                    {atsRunning ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <Zap size={15} />}
                    <span>{atsRunning ? 'Running ATS…' : 'Run ATS'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* ATS Progress Panel */}
            {atsProgress && (
              <div className="req-ats-progress">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                    <Zap size={14} style={{ verticalAlign: -2, marginRight: 4, color: 'var(--warning)' }} />
                    ATS Screening {atsRunning ? 'in Progress' : 'Complete'}
                  </span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                    {atsProgress.processed}/{atsProgress.total} processed
                  </span>
                </div>
                <div className="req-score-bar-track" style={{ height: 6, marginBottom: 'var(--space-3)' }}>
                  <div className="req-score-bar-fill" style={{
                    width: atsProgress.total > 0 ? `${(atsProgress.processed / atsProgress.total) * 100}%` : '0%',
                    background: atsRunning ? 'var(--warning)' : 'var(--success)',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
                {atsProgress.results.length > 0 && (
                  <div style={{ maxHeight: 200, overflowY: 'auto', fontSize: 'var(--text-xs)' }}>
                    {atsProgress.results.map((r: any, i: number) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '4px 0', borderBottom: '1px solid var(--border-subtle)',
                      }}>
                        <span>{r.candidateName}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <span style={{ fontWeight: 600 }}>{r.overallScore}%</span>
                          <span className="badge" style={{
                            background: r.decision === 'shortlisted' ? 'var(--success-bg)' : 'var(--error-bg)',
                            color: r.decision === 'shortlisted' ? 'var(--success)' : 'var(--error)',
                            fontSize: 10,
                          }}>
                            {r.decision === 'shortlisted' ? <UserCheck size={10} /> : <UserX size={10} />}
                            {' '}{r.decision}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {!atsRunning && atsProgress.processed > 0 && (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 'var(--space-2)' }} onClick={() => setAtsProgress(null)}>
                    <X size={12} /> Dismiss
                  </button>
                )}
              </div>
            )}

            {/* Application list */}
            <div className="req-apps-list" ref={appListRef} onScroll={handleAppScroll} style={{ overflowY: 'auto' }}>
              {appsLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-10)' }}><div className="spinner" /></div>
              ) : apps.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--space-10) var(--space-4)' }}>
                  <div className="empty-state-icon" style={{ width: 52, height: 52 }}><Users size={22} /></div>
                  <div className="empty-state-title" style={{ fontSize: 'var(--text-sm)' }}>
                    {(appCounts.total || 0) === 0 ? 'No applications received yet' : `No ${appTab === 'all' ? '' : appTab} applications`}
                  </div>
                </div>
              ) : (
                apps.map(a => {
                  const cfg = STATUS_CFG[a.status] || STATUS_CFG.pending;
                  const cand = a.candidate;
                  return (
                    <div key={a._id} className="req-app-card" style={{ borderLeftColor: cfg.color, cursor: cand?.globalAlias ? 'pointer' : undefined }}
                         onClick={() => { if (cand?.globalAlias) navigate(`/talent-pool/${cand.globalAlias}/overview?appId=${a._id}&jobId=${id}`); }}>
                      <div className="req-app-row-1">
                        <div className="req-app-avatar" style={{ background: cand?.photo ? 'transparent' : cfg.bg, color: cfg.color }}>
                          {cand?.photo ? <img src={cand.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} /> : cfg.icon}
                        </div>
                        <div className="req-app-info" style={{ flex: 1, minWidth: 0 }}>
                          <div className="req-app-name">{cand?.name || a.candidateId}</div>
                          {cand?.headline && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{cand.headline}</div>}
                          {(cand?.experienceYears || cand?.location) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 4 }}>
                              {cand?.experienceYears ? <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 2 }}><Clock size={9} /> {cand.experienceYears} yrs</span> : null}
                              {cand?.location ? <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 2 }}><MapPin size={9} /> {cand.location}</span> : null}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--space-2)', flexShrink: 0 }}>
                          <ScoreBar score={a.resumeScore} />
                          <span className="badge" style={{ background: cfg.bg, color: cfg.color, fontSize: 10 }}>{cfg.label}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {loadingMore && <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}><div className="spinner" /></div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
