import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Briefcase, Send, CheckCircle, XCircle, MapPin, Clock,
  Building2, ArrowLeft, DollarSign, Globe, Phone, Mail,
  Users, Calendar, User,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { jobAPI, companyAPI, recruiterAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [job, setJob] = useState<any>(null);
  const [company, setCompany] = useState<any>(null);
  const [rec, setRec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const userSkills = (user?.skills || []).map((s: string) => s.toLowerCase());

  useEffect(() => {
    if (!id) return;
    Promise.all([
      jobAPI.getById(id).then((r: any) => {
        const j = r.data;
        setJob(j || null);
        if (j?.companyId) companyAPI.getPublic(j.companyId).then((cr: any) => setCompany(cr.data || null)).catch(() => {});
        if (j?.postedByRecruiterId) recruiterAPI.getPublic(j.postedByRecruiterId).then((rr: any) => setRec(rr.data || null)).catch(() => {});
      }),
      jobAPI.myApplications().then((r: any) => {
        const ids = new Set((r.data || []).map((a: any) => String(a.jobId?._id || a.jobId)));
        if (ids.has(id)) setAlreadyApplied(true);
      }),
    ]).catch(() => toast.error('Failed to load job')).finally(() => setLoading(false));
  }, [id]);

  const handleApply = async () => {
    if (!id) return;
    setApplying(true);
    try {
      await jobAPI.apply(id);
      setAlreadyApplied(true);
      toast.success('Application submitted!');
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('already') || msg.includes('Already')) { toast.error('Already applied'); setAlreadyApplied(true); }
      else if (msg.includes('closed')) toast.error('No longer accepting applications');
      else toast.error(msg || 'Could not apply');
    } finally { setApplying(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  if (!job) return (
    <div className="app-content">
      <div className="empty-state">
        <div className="empty-state-icon"><Briefcase size={28} /></div>
        <div className="empty-state-title">Job not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: 'var(--space-4)' }}><ArrowLeft size={14} /> Back to Jobs</button>
      </div>
    </div>
  );

  const getMatchPct = () => {
    if (!job.requiredSkills?.length) return 100;
    const m = job.requiredSkills.filter((s: string) => userSkills.includes(s.toLowerCase()));
    return Math.round((m.length / job.requiredSkills.length) * 100);
  };
  const matchPct = getMatchPct();
  const matched = job.requiredSkills?.filter((s: string) => userSkills.includes(s.toLowerCase())) || [];
  const missing = job.requiredSkills?.filter((s: string) => !userSkills.includes(s.toLowerCase())) || [];
  const branch = company?.branches?.find((b: any) => String(b._id) === job.branchId);

  // Merge recruiter info: prefer job-stored fields, fallback to API-fetched recruiter
  const recruiterName = job.recruiterName || rec?.name || '';
  const recruiterTitle = job.recruiterTitle || rec?.title || '';
  const recruiterTeamName = job.recruiterTeamName || rec?.teamName || '';
  const recruiterDepartment = job.recruiterDepartment || '';
  const recruiterAbout = job.recruiterAbout || rec?.about || '';
  const recruiterTeamSize = rec?.teamSize || 0;
  const companyName = job.companyName || company?.name || '';

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{job.title}</h1>
        </div>
        <div className="header-right">
          {alreadyApplied
            ? <span className="badge badge-blue" style={{ padding: '6px 16px' }}>Applied</span>
            : <button className="btn btn-primary" disabled={applying} onClick={handleApply}>
                {applying ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Send size={14} /> Apply Now</>}
              </button>}
        </div>
      </header>

      <div className="app-content page-enter jd-page">
        {/* ── Hero ── */}
        <section className="jd-hero">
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

        {matchPct < 100 && (
          <div className={matchPct >= 85 ? 'jd-match-banner jd-match-good' : matchPct >= 50 ? 'jd-match-banner jd-match-partial' : 'jd-match-banner jd-match-low'}>
            {matchPct >= 85 ? <CheckCircle size={15} /> : matchPct >= 50 ? <Clock size={15} /> : <XCircle size={15} />}
            {matchPct}% skill match — {matched.length} matched, {missing.length} missing
          </div>
        )}

        {/* ── Description ── */}
        <section className="jd-page-section">
          <h3 className="jd-page-heading">Description</h3>
          <div className="jd-prose"><ReactMarkdown>{job.description}</ReactMarkdown></div>
        </section>

        {/* ── Skills ── */}
        {job.requiredSkills?.length > 0 && (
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
              {job.location && <div className="jd-detail-row"><span className="jd-detail-label">Location</span><span><MapPin size={12} /> {job.location}</span></div>}
              {job.branchName && <div className="jd-detail-row"><span className="jd-detail-label">Branch</span><span><Building2 size={12} /> {job.branchName}</span></div>}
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
