import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Briefcase, Building2, MapPin, Clock, DollarSign,
  CheckCircle, XCircle, Send, Calendar, User, Users, Globe, Phone, Mail,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { jobAPI, companyAPI, recruiterAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const statusSteps = ['submitted', 'shortlisted', 'interviewing', 'hired'] as const;

const statusMeta: Record<string, { label: string; color: string; icon: any }> = {
  submitted:    { label: 'Submitted',    color: 'var(--accent-primary)', icon: Send },
  shortlisted:  { label: 'Shortlisted',  color: 'var(--info)',           icon: CheckCircle },
  interviewing: { label: 'Interviewing', color: 'var(--warning)',        icon: Clock },
  rejected:     { label: 'Rejected',     color: 'var(--error)',          icon: XCircle },
  hired:        { label: 'Hired',        color: 'var(--success)',        icon: CheckCircle },
};

export default function ApplicationDetailPage() {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [app, setApp] = useState<any>(null);
  const [company, setCompany] = useState<any>(null);
  const [rec, setRec] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const userSkills = (user?.skills || []).map((s: string) => s.toLowerCase());

  useEffect(() => {
    if (!appId) return;
    jobAPI.getApplication(appId)
      .then((res: any) => {
        const a = res.data;
        setApp(a || null);
        const j = a?.job;
        if (j?.companyId) companyAPI.getPublic(j.companyId).then((cr: any) => setCompany(cr.data || null)).catch(() => {});
        if (j?.postedByRecruiterId) recruiterAPI.getPublic(j.postedByRecruiterId).then((rr: any) => setRec(rr.data || null)).catch(() => {});
      })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [appId]);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  if (!app) return (
    <div className="app-content">
      <div className="empty-state">
        <div className="empty-state-icon"><Briefcase size={28} /></div>
        <div className="empty-state-title">Application not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/applications')} style={{ marginTop: 'var(--space-4)' }}><ArrowLeft size={14} /> Back</button>
      </div>
    </div>
  );

  const job = app.job;
  const status = app.status || 'submitted';
  const meta = statusMeta[status] || statusMeta.submitted;
  const StatusIcon = meta.icon;
  const isRejected = status === 'rejected';
  const activeIdx = isRejected ? -1 : statusSteps.indexOf(status as any);

  const branch = company?.branches?.find((b: any) => String(b._id) === job?.branchId);
  const recruiterName = job?.recruiterName || rec?.name || '';
  const recruiterTitle = job?.recruiterTitle || rec?.title || '';
  const recruiterTeamName = job?.recruiterTeamName || rec?.teamName || '';
  const recruiterDepartment = job?.recruiterDepartment || '';
  const recruiterAbout = job?.recruiterAbout || rec?.about || '';
  const recruiterTeamSize = rec?.teamSize || 0;
  const companyName = job?.companyName || company?.name || '';

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/applications')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">Application Details</h1>
        </div>
        <div className="header-right">
          <span className="badge" style={{ background: meta.color, color: '#1E1E1E', padding: '5px 14px', fontWeight: 600 }}><StatusIcon size={12} /> {meta.label}</span>
        </div>
      </header>

      <div className="app-content page-enter jd-page">

        {/* ── Hero ── */}
        {job && (
          <section className="jd-hero" style={{ cursor: 'pointer' }} onClick={() => navigate(`/jobs/${job._id}`)}>
            {company?.thumbnail?.url
              ? <img src={company.thumbnail.url} alt="" className="jd-hero-thumb" />
              : <div className="jd-hero-avatar"><Briefcase size={24} /></div>}
            <div className="jd-hero-info">
              <h2 className="jd-hero-title">{job.title}</h2>
              <div className="jd-hero-meta">
                {companyName && <span><Building2 size={13} /> {companyName}</span>}
                {job.location && <span><MapPin size={13} /> {job.location}</span>}
                {job.branchName && <span><Building2 size={13} /> {job.branchName}</span>}
                <span><Clock size={13} /> {job.experienceMin}–{job.experienceMax} yrs</span>
                {job.jobType && <span className="badge badge-blue">{job.jobType}</span>}
              </div>
              {(job.salaryMin || job.salaryMax) && (
                <div className="jd-salary"><DollarSign size={13} /> {job.salaryCurrency || 'USD'} {job.salaryMin?.toLocaleString()}{job.salaryMax ? ` – ${job.salaryMax.toLocaleString()}` : ''}</div>
              )}
            </div>
          </section>
        )}

        {/* ── Status Tracker ── */}
        <section className="jd-page-section">
          <h3 className="jd-page-heading">Application Status</h3>
          <div className="apd-tracker" style={{ marginBottom: 0 }}>
            {statusSteps.map((step, i) => {
              const stepMeta = statusMeta[step];
              const done = !isRejected && i <= activeIdx;
              const current = !isRejected && i === activeIdx;
              return (
                <div key={step} className={`apd-step ${done ? 'apd-step-done' : ''} ${current ? 'apd-step-current' : ''}`}>
                  <div className="apd-step-dot" style={done ? { background: stepMeta.color, borderColor: stepMeta.color } : undefined} />
                  <span className="apd-step-label">{stepMeta.label}</span>
                  {i < statusSteps.length - 1 && <div className={`apd-step-line ${done && i < activeIdx ? 'apd-step-line-done' : ''}`} />}
                </div>
              );
            })}
            {isRejected && (
              <div className="apd-rejected-banner"><XCircle size={14} /> Application was rejected</div>
            )}
          </div>
        </section>

        {/* ── Score & Stats ── */}
        <section className="jd-page-section">
          <h3 className="jd-page-heading">Match Analysis</h3>
          <div className="apd-stats-grid" style={{ marginBottom: 'var(--space-3)' }}>
            <div className="apd-stat-card">
              <div className="apd-stat-value" style={{ color: app.resumeScore >= 70 ? 'var(--success)' : 'var(--warning)' }}>{app.resumeScore}%</div>
              <div className="apd-stat-label">Match Score</div>
            </div>
            <div className="apd-stat-card">
              <div className="apd-stat-value" style={{ color: 'var(--success)' }}>{app.matchedSkills?.length || 0}</div>
              <div className="apd-stat-label">Skills Matched</div>
            </div>
            <div className="apd-stat-card">
              <div className="apd-stat-value" style={{ color: 'var(--error)' }}>{app.missingSkills?.length || 0}</div>
              <div className="apd-stat-label">Skills Missing</div>
            </div>
            <div className="apd-stat-card">
              <div className="apd-stat-value" style={{ color: 'var(--text-secondary)' }}>
                <Calendar size={14} /> {new Date(app.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <div className="apd-stat-label">Applied On</div>
            </div>
          </div>

          {/* Skills breakdown */}
          {(app.matchedSkills?.length > 0 || app.missingSkills?.length > 0) && (
            <>
              {app.matchedSkills?.length > 0 && (
                <div style={{ marginBottom: 'var(--space-3)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginBottom: 4 }}>Matched Skills</div>
                  <div className="jd-skills">{app.matchedSkills.map((s: string) => <span key={s} className="jd-skill matched">{s} <CheckCircle size={10} /></span>)}</div>
                </div>
              )}
              {app.missingSkills?.length > 0 && (
                <div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginBottom: 4 }}>Missing Skills</div>
                  <div className="jd-skills">{app.missingSkills.map((s: string) => <span key={s} className="jd-skill missing">{s} <XCircle size={10} /></span>)}</div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ── Job Description ── */}
        {job?.description && (
          <section className="jd-page-section">
            <h3 className="jd-page-heading">Job Description</h3>
            <div className="jd-prose"><ReactMarkdown>{job.description}</ReactMarkdown></div>
          </section>
        )}

        {/* ── Required Skills ── */}
        {job?.requiredSkills?.length > 0 && (
          <section className="jd-page-section">
            <h3 className="jd-page-heading">Required Skills</h3>
            <div className="jd-skills">
              {job.requiredSkills.map((s: string) => {
                const ok = userSkills.includes(s.toLowerCase());
                return <span key={s} className={`jd-skill ${ok ? 'matched' : 'missing'}`}>{s} {ok ? <CheckCircle size={10} /> : <XCircle size={10} />}</span>;
              })}
            </div>
          </section>
        )}

        {/* ── Posted By (Recruiter & Team) ── */}
        {recruiterName && (
          <section className="jd-page-section">
            <h3 className="jd-page-heading"><User size={15} /> Posted By</h3>
            <div className="jd-detail-grid">
              <div className="jd-detail-row"><span className="jd-detail-label">Recruiter</span><span>{recruiterName}</span></div>
              {recruiterTitle && <div className="jd-detail-row"><span className="jd-detail-label">Role</span><span>{recruiterTitle}</span></div>}
              {recruiterTeamName && <div className="jd-detail-row"><span className="jd-detail-label">Team</span><span><Users size={12} /> {recruiterTeamName}{recruiterTeamSize > 0 ? ` · ${recruiterTeamSize} members` : ''}</span></div>}
              {recruiterDepartment && recruiterDepartment !== recruiterTitle && (
                <div className="jd-detail-row"><span className="jd-detail-label">Department</span><span>{recruiterDepartment}</span></div>
              )}
              {companyName && <div className="jd-detail-row"><span className="jd-detail-label">Company</span><span><Building2 size={12} /> {companyName}</span></div>}
              {job?.branchName && <div className="jd-detail-row"><span className="jd-detail-label">Branch</span><span><MapPin size={12} /> {job.branchName}</span></div>}
            </div>
            {recruiterAbout && <p className="jd-detail-about">{recruiterAbout}</p>}
          </section>
        )}

        {/* ── Company ── */}
        {company && (
          <section className="jd-page-section">
            <h3 className="jd-page-heading"><Building2 size={15} /> About {company.name}</h3>
            {company.description && <p className="jd-detail-about">{company.description}</p>}
            <div className="jd-detail-grid">
              {company.industry && <div className="jd-detail-row"><span className="jd-detail-label">Industry</span><span>{company.industry}</span></div>}
              {company.domain && <div className="jd-detail-row"><span className="jd-detail-label">Domain</span><span>{company.domain}</span></div>}
              {company.foundedYear && <div className="jd-detail-row"><span className="jd-detail-label">Founded</span><span><Calendar size={12} /> {company.foundedYear}</span></div>}
              {company.employeeCount && <div className="jd-detail-row"><span className="jd-detail-label">Employees</span><span><Users size={12} /> {company.employeeCount}</span></div>}
              {company.website && <div className="jd-detail-row"><span className="jd-detail-label">Website</span><a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}><Globe size={12} /> {company.website}</a></div>}
              {company.contactEmail && <div className="jd-detail-row"><span className="jd-detail-label">Email</span><span><Mail size={12} /> {company.contactEmail}</span></div>}
              {company.phone && <div className="jd-detail-row"><span className="jd-detail-label">Phone</span><span><Phone size={12} /> {company.phone}</span></div>}
              {company.address?.city && <div className="jd-detail-row"><span className="jd-detail-label">Headquarters</span><span><MapPin size={12} /> {[company.address.city, company.address.state, company.address.country].filter(Boolean).join(', ')}</span></div>}
            </div>
            {company.photos?.length > 0 && (
              <div className="jd-photo-strip">
                {company.photos.slice(0, 6).map((p: any) => <img key={p.filename} src={p.url} alt="" className="jd-photo" />)}
              </div>
            )}
          </section>
        )}

        {/* ── Branch ── */}
        {branch && (
          <section className="jd-page-section">
            <h3 className="jd-page-heading"><Building2 size={15} /> Branch — {branch.name}</h3>
            <div className="jd-detail-grid">
              {branch.address && <div className="jd-detail-row"><span className="jd-detail-label">Address</span><span><MapPin size={12} /> {[branch.address.street, branch.address.city, branch.address.state, branch.address.country].filter(Boolean).join(', ')}</span></div>}
              {branch.phone && <div className="jd-detail-row"><span className="jd-detail-label">Phone</span><span><Phone size={12} /> {branch.phone}</span></div>}
              {branch.email && <div className="jd-detail-row"><span className="jd-detail-label">Email</span><span><Mail size={12} /> {branch.email}</span></div>}
              {branch.isPrimary && <div className="jd-detail-row"><span className="jd-detail-label">Type</span><span className="badge badge-green">Primary Branch</span></div>}
            </div>
            {branch.photos?.length > 0 && (
              <div className="jd-photo-strip">
                {branch.photos.slice(0, 6).map((p: any) => <img key={p.filename} src={p.url} alt="" className="jd-photo" />)}
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
