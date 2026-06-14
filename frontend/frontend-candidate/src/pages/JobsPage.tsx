import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase, Send, CheckCircle, XCircle, MapPin, Clock,
  Building2, DollarSign, ChevronDown, X, Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface JobItem {
  _id: string; title: string; description: string; companyId: string;
  companyName?: string; recruiterName?: string; requiredSkills: string[];
  experienceMin: number; experienceMax: number; location?: string;
  jobType?: string; salaryMin?: number; salaryMax?: number;
  salaryCurrency?: string; status?: string; createdAt: string; isActive: boolean;
}

export default function JobsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<string | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());

  /* filters */
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [expFilter, setExpFilter] = useState('');
  const [salaryFilter, setSalaryFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'match'>('newest');
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const activeFilterCount = [locationFilter, jobTypeFilter, expFilter, salaryFilter].filter(Boolean).length;
  const hiddenFilterCount = [jobTypeFilter, expFilter, salaryFilter].filter(Boolean).length;

  useEffect(() => {
    Promise.all([
      jobAPI.list().then((r: any) => setJobs(r.data || [])),
      jobAPI.myApplications().then((r: any) => {
        setApplied(new Set((r.data || []).map((a: any) => String(a.jobId?._id || a.jobId))));
      }),
    ]).catch(() => toast.error('Failed to load jobs')).finally(() => setLoading(false));
  }, []);

  const handleApply = async (jobId: string) => {
    setApplying(jobId);
    try {
      await jobAPI.apply(jobId);
      setApplied(prev => new Set(prev).add(jobId));
      toast.success('Application submitted!');
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('already')) { toast.error('Already applied'); setApplied(prev => new Set(prev).add(jobId)); }
      else if (msg.includes('closed')) toast.error('No longer accepting applications');
      else toast.error(msg || 'Could not apply');
    } finally { setApplying(null); }
  };

  const userSkills = (user?.skills || []).map(s => s.toLowerCase());
  const getMatchPct = (job: JobItem) => {
    if (!job.requiredSkills?.length) return 100;
    const m = job.requiredSkills.filter(s => userSkills.includes(s.toLowerCase()));
    return Math.round((m.length / job.requiredSkills.length) * 100);
  };

  const filtered = jobs.filter(j => {
    if (applied.has(j._id)) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!j.title.toLowerCase().includes(q) && !j.requiredSkills.some(s => s.toLowerCase().includes(q)) && !j.description.toLowerCase().includes(q) && !(j.companyName || '').toLowerCase().includes(q)) return false;
    }
    if (locationFilter && !(j.location || '').toLowerCase().includes(locationFilter.toLowerCase())) return false;
    if (jobTypeFilter && j.jobType !== jobTypeFilter) return false;
    if (expFilter) { const maxExp = Number(expFilter); if (!Number.isNaN(maxExp) && j.experienceMin > maxExp) return false; }
    if (salaryFilter) { const minSal = Number(salaryFilter); if (!Number.isNaN(minSal) && j.salaryMax && j.salaryMax < minSal) return false; }
    return true;
  });

  const sorted = [...filtered].sort((a, b) =>
    sortBy === 'match' ? getMatchPct(b) - getMatchPct(a) : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const clearFilters = () => { setLocationFilter(''); setJobTypeFilter(''); setExpFilter(''); setSalaryFilter(''); };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  /* ═══════════════ JOB LIST ═══════════════ */
  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Browse Jobs</h1></div>
        <div className="header-right">
        </div>
      </header>
      <div className="app-content page-enter">
        {/* search + inline filters */}
        <div className="jb-toolbar">
          <div className="jb-search-wrap">
            <input className="jb-search" placeholder="Search jobs, companies, or skills…" value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button className="jb-search-clear" onClick={() => setSearch('')}><X size={14} /></button>}
          </div>
          <input className="jb-inline-input" placeholder="Location" value={locationFilter} onChange={e => setLocationFilter(e.target.value)} />
          <div className="jb-select-wrap jb-inline-select">
            <select className="jb-inline-input" value={sortBy} onChange={e => setSortBy(e.target.value as any)}>
              <option value="newest">Newest</option>
              <option value="match">Best Match</option>
            </select>
            <ChevronDown size={12} className="jb-select-arrow" />
          </div>
          <button className={`jb-filter-icon ${filtersExpanded ? 'active' : ''}`} onClick={() => setFiltersExpanded(p => !p)}>
            <Filter size={16} />
            {hiddenFilterCount > 0 && <span className="jb-filter-count">{hiddenFilterCount}</span>}
          </button>
          {activeFilterCount > 0 && (
            <button className="jb-inline-clear" onClick={clearFilters}><X size={12} /></button>
          )}
        </div>

        {/* expandable filters */}
        {filtersExpanded && (
          <div className="jb-filter-panel">
            <div className="jb-filter-grid">
              <div className="jb-filter-field">
                <label className="jb-filter-label">Max Experience (yrs)</label>
                <input className="jb-inline-input" style={{ width: '100%' }} type="number" placeholder="e.g. 5" value={expFilter} onChange={e => setExpFilter(e.target.value)} />
              </div>
              <div className="jb-filter-field">
                <label className="jb-filter-label">Min Salary</label>
                <input className="jb-inline-input" style={{ width: '100%' }} type="number" placeholder="e.g. 80000" value={salaryFilter} onChange={e => setSalaryFilter(e.target.value)} />
              </div>
              <div className="jb-filter-field">
                <label className="jb-filter-label">Job Type</label>
                <div className="jb-select-wrap" style={{ width: '100%' }}>
                  <select className="jb-inline-input" style={{ width: '100%' }} value={jobTypeFilter} onChange={e => setJobTypeFilter(e.target.value)}>
                    <option value="">All Types</option>
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                    <option value="remote">Remote</option>
                  </select>
                  <ChevronDown size={12} className="jb-select-arrow" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* empty */}
        {sorted.length === 0 && (
          <div className="empty-state" style={{ marginTop: 'var(--space-8)' }}>
            <div className="empty-state-icon"><Briefcase size={28} /></div>
            <div className="empty-state-title">No jobs found</div>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>Try adjusting your search or filters.</p>
          </div>
        )}

        {/* cards */}
        <div className="jb-list">
          {sorted.map(job => {
            const matchPct = getMatchPct(job);
            const alreadyApplied = applied.has(job._id);
            const matchColor = matchPct >= 85 ? 'var(--success)' : matchPct >= 50 ? 'var(--warning)' : 'var(--error)';
            return (
              <div key={job._id} className="jb-card" style={{ borderLeftColor: matchColor }}
                   onClick={() => navigate(`/jobs/${job._id}`)}>
                <div className="jb-card-body">
                  <div className="jb-card-top">
                    <h3 className="jb-card-title">{job.title}</h3>
                    {job.companyName && <span className="jb-card-company">@ {job.companyName}</span>}
                    {matchPct >= 85 && <span className="badge badge-green" style={{ fontSize: 10 }}>Strong Match</span>}
                    {matchPct >= 50 && matchPct < 85 && <span className="badge badge-orange" style={{ fontSize: 10 }}>Partial</span>}
                  </div>
                  <div className="jb-card-skills">
                    {job.requiredSkills.slice(0, 5).map(s => (
                      <span key={s} className={`skill-chip ${userSkills.includes(s.toLowerCase()) ? 'matched' : ''}`}>{s}</span>
                    ))}
                    {job.requiredSkills.length > 5 && <span className="jb-more">+{job.requiredSkills.length - 5}</span>}
                  </div>
                  <div className="jb-card-meta">
                    <span><Clock size={11} /> {job.experienceMin}–{job.experienceMax} yrs</span>
                    {job.location && <span><MapPin size={11} /> {job.location}</span>}
                    {job.jobType && <span>{job.jobType}</span>}
                    {job.salaryMin && <span><DollarSign size={11} /> {job.salaryCurrency || 'USD'} {job.salaryMin?.toLocaleString()}{job.salaryMax ? `–${job.salaryMax.toLocaleString()}` : ''}</span>}
                    <span>{matchPct}% match</span>
                  </div>
                </div>
                <div className="jb-card-right" onClick={e => e.stopPropagation()}>
                  {alreadyApplied
                    ? <span className="badge badge-blue" style={{ padding: '5px 12px' }}>Applied</span>
                    : <button className="btn btn-primary" style={{ padding: '8px 20px', fontSize: 'var(--text-sm)' }} disabled={applying === job._id} onClick={() => handleApply(job._id)}>
                        {applying === job._id ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Send size={14} /> Apply</>}
                      </button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
