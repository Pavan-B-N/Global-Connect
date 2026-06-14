import React, { useState, KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Star, MapPin, Clock, DollarSign, X, Briefcase, ChevronDown, Globe, Bell, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { profileAPI } from '../services/api';

export default function TalentPoolPage() {
  const [filters, setFilters] = useState({ search: '', location: '', minExp: '', minSalary: '', openToWork: '' });
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const sf = (k: string, v: string) => setFilters(p => ({ ...p, [k]: v }));

  const addSkill = (raw: string) => {
    const items = raw.split(',').map(s => s.trim().toLowerCase()).filter(s => s && !skills.includes(s));
    if (items.length) setSkills(prev => [...prev, ...items]);
    setSkillInput('');
  };

  const handleSkillKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (skillInput.trim()) addSkill(skillInput); }
  };

  const handleSkillChange = (val: string) => { if (val.includes(',')) addSkill(val); else setSkillInput(val); };

  const removeSkill = (s: string) => setSkills(prev => prev.filter(x => x !== s));

  const handleSearch = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const params: Record<string, string> = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (skills.length) params.skills = skills.join(',');
      if (filters.minExp) params.minExp = filters.minExp;
      if (filters.location.trim()) params.location = filters.location.trim();
      if (filters.minSalary) params.minSalary = filters.minSalary;
      if (filters.openToWork) params.openToWork = filters.openToWork;
      const r: any = await profileAPI.search(params);
      setResults(r.data || []);
    } catch (err: any) { toast.error(err.message); } finally { setLoading(false); }
  };

  const clearAll = () => {
    setFilters({ search: '', location: '', minExp: '', minSalary: '', openToWork: '' });
    setSkills([]);
    setSkillInput('');
    setResults([]);
    setSearched(false);
  };

  const activeFilterCount = [filters.location, filters.minExp, filters.minSalary, filters.openToWork].filter(Boolean).length + skills.length;
  const hiddenFilterCount = [filters.minExp, filters.minSalary].filter(Boolean).length + skills.length;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <h1 className="header-title">Talent Pool</h1>
        </div>
        {searched && (
          <div className="header-right">
            <span className="badge badge-purple">{results.length} result{results.length !== 1 ? 's' : ''}</span>
          </div>
        )}
      </header>

      <div className="app-content page-enter">

        {/* ── Inline toolbar ── */}
        <div className="jb-toolbar">
          <div className="jb-search-wrap">
            <input className="jb-search" placeholder="Search by name, headline, or skill..." value={filters.search} onChange={e => sf('search', e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
            {filters.search && <button className="jb-search-clear" onClick={() => sf('search', '')}><X size={14} /></button>}
          </div>
          <input className="jb-inline-input" placeholder="Location" value={filters.location} onChange={e => sf('location', e.target.value)} />
          <div className="jb-select-wrap jb-inline-select">
            <select className="jb-inline-input" value={filters.openToWork} onChange={e => sf('openToWork', e.target.value)}>
              <option value="">Open to Work</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
            <ChevronDown size={12} className="jb-select-arrow" />
          </div>
          <button className={`jb-filter-icon ${filtersExpanded ? 'active' : ''}`} onClick={() => setFiltersExpanded(p => !p)}>
            <Filter size={16} />
            {hiddenFilterCount > 0 && <span className="jb-filter-count">{hiddenFilterCount}</span>}
          </button>
          {activeFilterCount > 0 && (
            <button className="jb-inline-clear" onClick={clearAll}><X size={12} /></button>
          )}
          <button className="btn btn-primary" style={{ padding: '6px 16px', fontSize: 'var(--text-xs)', flexShrink: 0 }} onClick={handleSearch} disabled={loading}>
            {loading ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Search size={14} /> Search</>}
          </button>
        </div>

        {/* ── Expandable filters ── */}
        {filtersExpanded && (
          <div className="jb-filter-panel">
            <div className="jb-filter-grid">
              <div className="jb-filter-field">
                <label className="jb-filter-label">Min Experience (yrs)</label>
                <input className="jb-inline-input" style={{ width: '100%' }} type="number" placeholder="e.g. 2" value={filters.minExp} onChange={e => sf('minExp', e.target.value)} />
              </div>
              <div className="jb-filter-field">
                <label className="jb-filter-label">Min Salary</label>
                <input className="jb-inline-input" style={{ width: '100%' }} type="number" placeholder="e.g. 80000" value={filters.minSalary} onChange={e => sf('minSalary', e.target.value)} />
              </div>
              <div className="jb-filter-field">
                <label className="jb-filter-label">Skills</label>
                <input
                  className="jb-inline-input"
                  style={{ width: '100%' }}
                  value={skillInput}
                  onChange={e => handleSkillChange(e.target.value)}
                  onKeyDown={handleSkillKey}
                  onBlur={() => { if (skillInput.trim()) addSkill(skillInput); }}
                  placeholder="Type & press Enter or comma..."
                />
                {skills.length > 0 && (
                  <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap', marginTop: 'var(--space-2)' }}>
                    {skills.map(s => (
                      <span key={s} className="skill-chip">
                        {s} <button className="skill-chip-remove" onClick={() => removeSkill(s)}><X size={12} /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── No-search state ── */}
        {!searched && !loading && (
          <div className="tp-hero">
            <div className="tp-hero-icon"><Users size={32} /></div>
            <h2 className="tp-hero-title">Find the right talent</h2>
            <p className="tp-hero-desc">Search across the entire candidate pool using keywords, skills, experience, location, and more.</p>
          </div>
        )}

        {/* ── Empty results ── */}
        {searched && results.length === 0 && !loading && (
          <div className="empty-state" style={{ marginTop: 'var(--space-8)' }}>
            <div className="empty-state-icon"><Users size={28} /></div>
            <div className="empty-state-title">No candidates found</div>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>Try broadening your search or adjusting filters</p>
          </div>
        )}

        {/* ── Results ── */}
        {results.length > 0 && (
          <div className="tp-results">
            {results.map((c: any) => (
              <Link key={c._id || c.globalAlias} to={`/talent-pool/${c.globalAlias}/overview`} className="tp-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="tp-card-main">
                  {/* Row 1: name + badges */}
                  <div className="tp-card-header">
                    <div className="tp-card-avatar">
                      {(c.name || c.globalAlias || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="tp-card-identity">
                      <h3 className="tp-card-name">{c.name || c.globalAlias}</h3>
                      <p className="tp-card-headline">{c.headline || 'No headline'}</p>
                    </div>
                    <div className="tp-card-badges">
                      {c.isOpenToWork && <span className="tp-badge tp-badge-green"><Bell size={10} /> Open to Work</span>}
                      {c.noticePeriodDays > 0 && <span className="tp-badge tp-badge-blue"><Clock size={10} /> {c.noticePeriodDays}d notice</span>}
                    </div>
                  </div>

                  {/* Row 2: meta */}
                  <div className="tp-card-meta">
                    <span className="tp-card-meta-item"><Briefcase size={12} /> {c.experienceYears || 0} yrs</span>
                    {c.location && <span className="tp-card-meta-item"><MapPin size={12} /> {c.location}</span>}
                    {c.salaryExpectation > 0 && <span className="tp-card-meta-item"><DollarSign size={12} /> {c.salaryExpectation?.toLocaleString()} {c.salaryCurrency || 'USD'}</span>}
                    {c.preferredLocations?.length > 0 && <span className="tp-card-meta-item"><Globe size={12} /> {c.preferredLocations.join(', ')}</span>}
                  </div>

                  {/* Row 3: skills */}
                  {c.skills?.length > 0 && (
                    <div className="skill-chips">
                      {(c.skills || []).slice(0, 8).map((s: string) => <span key={s} className="skill-chip">{s}</span>)}
                      {c.skills.length > 8 && <span className="skill-chip" style={{ opacity: 0.5 }}>+{c.skills.length - 8}</span>}
                    </div>
                  )}
                </div>

                {/* Trust score */}
                <div className="tp-card-score">
                  <div className="tp-score-ring">
                    <Star size={16} />
                    <span className="tp-score-value">{c.trustScore || 0}</span>
                  </div>
                  <span className="tp-score-label">Trust</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
