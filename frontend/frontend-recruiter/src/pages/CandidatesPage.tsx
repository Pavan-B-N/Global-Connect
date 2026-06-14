import React, { useState } from 'react';
import { Search, Users, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { profileAPI } from '../services/api';

export default function CandidatesPage() {
  const [skills, setSkills] = useState('');
  const [minExp, setMinExp] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const params: Record<string, string> = {};
      if (skills.trim()) params.skills = skills.trim();
      if (minExp) params.minExp = minExp;
      if (openOnly) params.openToWork = 'true';
      const r: any = await profileAPI.search(params);
      setResults(r.data || []);
    } catch (err: any) { toast.error(err.message); } finally { setLoading(false); }
  };

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Search Candidates</h1></div></header>
      <div className="app-content page-enter">
        <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 'var(--space-3)', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label">Skills (comma separated)</label><input className="form-input" placeholder="typescript, react, node.js" value={skills} onChange={e => setSkills(e.target.value)} /></div>
            <div className="form-group" style={{ marginBottom: 0 }}><label className="form-label">Min Experience</label><input className="form-input" type="number" min={0} placeholder="0" value={minExp} onChange={e => setMinExp(e.target.value)} /></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 4 }}>
              <input type="checkbox" checked={openOnly} onChange={e => setOpenOnly(e.target.checked)} style={{ accentColor: 'var(--accent-primary)' }} />
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>Open to Work</span>
            </div>
            <button className="btn btn-primary" onClick={handleSearch} disabled={loading}>
              {loading ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <><Search size={14} /> Search</>}
            </button>
          </div>
        </div>

        {searched && results.length === 0 && (
          <div className="empty-state"><div className="empty-state-icon"><Users size={28} /></div><div className="empty-state-title">No candidates found</div><p style={{ color: 'var(--text-muted)' }}>Try different search criteria</p></div>
        )}

        {results.length > 0 && (
          <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
            {results.map((c: any) => (
              <div key={c._id || c.globalAlias} className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 'var(--space-4)', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>{c.name || c.globalAlias}</h3>
                    {c.isOpenToWork && <span className="badge badge-green">Open</span>}
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 8 }}>{c.headline || `${c.experienceYears || 0} years experience`}</p>
                  <div className="skill-chips">{(c.skills || []).slice(0, 6).map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-secondary)', fontWeight: 700, fontSize: 'var(--text-xl)' }}><Star size={16} /> {c.trustScore || 0}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>Trust Score</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
