import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, Globe, Search, MapPin, CheckCircle, Clock, Shield, AlertTriangle, Ban, XCircle } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const VERIFICATION_LABELS: Record<string, { label: string; badge: string; icon: any }> = {
  pending_review: { label: 'Pending Review', badge: 'badge-amber', icon: Clock },
  verification_in_progress: { label: 'Verification In Progress', badge: 'badge-cyan', icon: Shield },
  verified: { label: 'Verified', badge: 'badge-emerald', icon: CheckCircle },
  rejected: { label: 'Rejected', badge: 'badge-rose', icon: AlertTriangle },
};

export default function CompaniesPage() {
  const nav = useNavigate();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'verified' | 'under_review' | 'rejected' | 'blocked'>('all');

  useEffect(() => { adminAPI.companies().then(d => setCompanies(d || [])).catch(() => toast.error('Failed to load')).finally(() => setLoading(false)); }, []);

  const filtered = useMemo(() => {
    let list = companies;
    if (tab === 'verified') list = list.filter((c: any) => c.verificationStatus === 'verified' && !c.isBlocked);
    else if (tab === 'under_review') list = list.filter((c: any) => ['pending_review', 'verification_in_progress'].includes(c.verificationStatus) && !c.isBlocked);
    else if (tab === 'blocked') list = list.filter((c: any) => c.isBlocked);
    else if (tab === 'rejected') list = list.filter((c: any) => c.verificationStatus === 'rejected' && !c.isBlocked);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c: any) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.companyAlias || '').toLowerCase().includes(q) ||
        (c.industry || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [companies, search, tab]);

  const counts = useMemo(() => ({
    all: companies.length,
    verified: companies.filter((c: any) => c.verificationStatus === 'verified' && !c.isBlocked).length,
    under_review: companies.filter((c: any) => ['pending_review', 'verification_in_progress'].includes(c.verificationStatus) && !c.isBlocked).length,
    blocked: companies.filter((c: any) => c.isBlocked).length,
    rejected: companies.filter((c: any) => c.verificationStatus === 'rejected' && !c.isBlocked).length,
  }), [companies]);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Companies</h1><span className="badge badge-cyan" style={{ marginLeft: 12 }}>{companies.length} registered</span></div>
        <div className="header-right">
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" placeholder="Search companies..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36, width: 280 }} />
          </div>
          <button className="btn btn-primary" onClick={() => nav('/register-company')}><Plus size={16} /> Register Company</button>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="tab-bar">
          {[
            { key: 'all' as const, label: 'All', icon: Building2 },
            { key: 'verified' as const, label: 'Verified', icon: CheckCircle },
            { key: 'under_review' as const, label: 'Under Review', icon: Clock },
            { key: 'rejected' as const, label: 'Rejected', icon: XCircle },
            { key: 'blocked' as const, label: 'Blocked', icon: Ban },
          ].map(t => (
            <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <t.icon size={14} /> {t.label} <span className="badge" style={{ fontSize: 10, padding: '1px 6px', marginLeft: 2 }}>{counts[t.key]}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 && <div className="empty-state"><Building2 size={48} /><h3>{search ? 'No matching companies' : tab === 'all' ? 'No companies registered yet' : `No ${tab.replace('_', ' ')} companies`}</h3><p style={{ color: 'var(--text-muted)' }}>{search ? 'Try a different search query.' : tab === 'all' ? 'Click "Register Company" to onboard a new company.' : 'No companies match this filter.'}</p></div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 'var(--space-4)' }}>
          {filtered.map((c: any) => {
            const vs = VERIFICATION_LABELS[c.verificationStatus] || VERIFICATION_LABELS.pending_review;
            const VIcon = vs.icon;
            return (
              <div key={c._id} className="card card-clickable" onClick={() => nav(`/companies/${c._id}`)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Building2 size={20} style={{ color: 'var(--accent-primary)' }} />
                    </div>
                    <div>
                      <h3 style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{c.name}</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>@{c.companyAlias}</p>
                    </div>
                  </div>
                  <span className={`badge ${c.isBlocked ? 'badge-rose' : vs.badge}`} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)' }}>
                    {c.isBlocked ? <><AlertTriangle size={11} /> Blocked</> : <><VIcon size={11} /> {vs.label}</>}
                  </span>
                </div>
                {c.industry && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)', marginBottom: 8 }}><Globe size={14} />{c.industry}</div>}
                {c.address?.city && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}><MapPin size={12} />{[c.address.city, c.address.state, c.address.country].filter(Boolean).join(', ')}</div>}
                <div style={{ marginTop: 12, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Click for details →</div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
