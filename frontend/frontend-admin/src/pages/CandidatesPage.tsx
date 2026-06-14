import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Search, Star, Briefcase } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function CandidatesPage() {
  const nav = useNavigate();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { adminAPI.candidates().then(d => setCandidates(d || [])).catch(() => toast.error('Failed to load')).finally(() => setLoading(false)); }, []);

  const filtered = candidates.filter((c: any) => {
    const q = search.toLowerCase();
    return !q || (c.name || '').toLowerCase().includes(q) || (c.globalAlias || '').toLowerCase().includes(q) || (c.skills || []).some((s: string) => s.toLowerCase().includes(q));
  });

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Candidates</h1><span className="badge badge-cyan" style={{ marginLeft: 12 }}>{candidates.length} total</span></div>
        <div className="header-right" style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" placeholder="Search by name, alias, or skill..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36, width: 280 }} />
        </div>
      </header>
      <div className="app-content page-enter">
        {filtered.length === 0 && <div className="empty-state"><User size={48} /><h3>{search ? 'No matching candidates' : 'No candidates registered'}</h3></div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-4)' }}>
          {filtered.map((c: any) => (
            <div key={c._id} className="card card-clickable" onClick={() => nav(`/candidates/${c._id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--text-lg)' }}>{c.name || 'Unnamed'}</h3>
                  {c.globalAlias && <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>@{c.globalAlias}</p>}
                </div>
                <span className={`badge ${!c.isBlocked ? 'badge-emerald' : 'badge-rose'}`}>{!c.isBlocked ? 'Active' : 'Blocked'}</span>
              </div>
              {c.trustScore != null && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', color: 'var(--accent-primary)', marginBottom: 8 }}><Star size={14} /> Trust Score: {c.trustScore}</div>}
              {c.experience != null && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)', marginBottom: 8 }}><Briefcase size={14} /> {c.experience} yrs experience</div>}
              {c.skills?.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{c.skills.slice(0, 5).map((s: string) => <span key={s} className="badge badge-cyan">{s}</span>)}{c.skills.length > 5 && <span className="badge" style={{ background: 'var(--bg-tertiary)' }}>+{c.skills.length - 5}</span>}</div>}
              <div style={{ marginTop: 12, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Click for details →</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
