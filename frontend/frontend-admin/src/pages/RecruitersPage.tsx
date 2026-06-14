import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, Search, Building2 } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RecruitersPage() {
  const nav = useNavigate();
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { adminAPI.recruiters().then(d => setRecruiters(d || [])).catch(() => toast.error('Failed to load')).finally(() => setLoading(false)); }, []);

  const filtered = recruiters.filter((r: any) => {
    const q = search.toLowerCase();
    return !q || (r.name || '').toLowerCase().includes(q) || (r.recruiterAlias || '').toLowerCase().includes(q) || (r.companyName || r.companyAlias || '').toLowerCase().includes(q);
  });

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Recruiters</h1><span className="badge badge-cyan" style={{ marginLeft: 12 }}>{recruiters.length} total</span></div>
        <div className="header-right" style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" placeholder="Search by name, alias, or company..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36, width: 280 }} />
        </div>
      </header>
      <div className="app-content page-enter">
        {filtered.length === 0 && <div className="empty-state"><UserCheck size={48} /><h3>{search ? 'No matching recruiters' : 'No recruiters yet'}</h3></div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-4)' }}>
          {filtered.map((r: any) => (
            <div key={r._id} className="card card-clickable" onClick={() => nav(`/recruiters/${r._id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--text-lg)' }}>{r.name || 'Unnamed'}</h3>
                  {r.recruiterAlias && <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>@{r.recruiterAlias}</p>}
                </div>
                <span className={`badge ${!r.isBlocked ? 'badge-emerald' : 'badge-rose'}`}>{!r.isBlocked ? 'Active' : 'Blocked'}</span>
              </div>
              {(r.companyName || r.companyAlias) && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}><Building2 size={14} />{r.companyName || r.companyAlias}</div>}
              <div style={{ marginTop: 12, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Click for details →</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
