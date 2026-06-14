import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, UserCheck, Briefcase, ArrowRight, Clock, CheckCircle, AlertTriangle, Shield, Plus, BarChart3 } from 'lucide-react';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminAPI.stats().catch(() => ({ totalCompanies: 0, verifiedCompanies: 0, pendingCompanies: 0, rejectedCompanies: 0, totalRecruiters: 0, totalJobs: 0 })),
      adminAPI.companies().catch(() => []),
    ]).then(([s, c]) => { setStats(s); setCompanies(c || []); }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  const s = stats || {};
  const pendingList = companies.filter((c: any) => c.verificationStatus === 'pending_review' || c.verificationStatus === 'verification_in_progress');
  const recentCompanies = [...companies].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  const verifiedPct = s.totalCompanies > 0 ? Math.round((s.verifiedCompanies / s.totalCompanies) * 100) : 0;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <div>
            <h1 className="header-title">Welcome back, {user?.name || 'Admin'}</h1>
            <p className="header-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
        </div>
        <div className="header-right">
          <button className="btn btn-primary" onClick={() => nav('/companies', { state: { openCreate: true } })}><Plus size={16} /> Register Company</button>
        </div>
      </header>

      <div className="app-content page-enter">
        {/* Primary KPI Cards */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="stat-card" onClick={() => nav('/companies')} style={{ borderLeft: '3px solid var(--accent-primary)' }}>
            <div className="stat-icon emerald"><Building2 size={22} /></div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">Total Companies</div>
              <div className="stat-value">{s.totalCompanies}</div>
            </div>
            <ArrowRight size={16} style={{ color: 'var(--text-muted)', alignSelf: 'center' }} />
          </div>
          <div className="stat-card" onClick={() => nav('/companies')}>
            <div className="stat-icon cyan"><UserCheck size={22} /></div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">Recruiters</div>
              <div className="stat-value">{s.totalRecruiters}</div>
            </div>
          </div>
          <div className="stat-card" onClick={() => nav('/companies')}>
            <div className="stat-icon amber"><Briefcase size={22} /></div>
            <div style={{ flex: 1 }}>
              <div className="stat-label">Active Jobs</div>
              <div className="stat-value">{s.totalJobs}</div>
            </div>
          </div>
        </div>

        {/* Verification Breakdown + Pending Review */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>

          {/* Verification Breakdown */}
          <div className="card">
            <div className="card-header"><span className="card-title"><BarChart3 size={18} /> Verification Breakdown</span></div>
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--text-3xl)', fontWeight: 800 }}>{verifiedPct}%</span>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>verified</span>
              </div>
              <div style={{ height: 8, background: 'var(--surface-2)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${verifiedPct}%`, background: 'var(--gradient-primary)', borderRadius: 'var(--radius-full)', transition: 'width 0.6s ease' }} />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {[
                { label: 'Verified', value: s.verifiedCompanies, icon: CheckCircle, cls: 'badge-emerald' },
                { label: 'Pending', value: s.pendingCompanies, icon: Clock, cls: 'badge-amber' },
                { label: 'Rejected', value: s.rejectedCompanies, icon: AlertTriangle, cls: 'badge-rose' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <row.icon size={14} style={{ color: 'var(--text-muted)' }} />
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{row.label}</span>
                  </div>
                  <span className={`badge ${row.cls}`}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Reviews */}
          <div className="card">
            <div className="card-header">
              <span className="card-title"><Clock size={18} /> Pending Reviews</span>
              {pendingList.length > 0 && <span className="badge badge-amber">{pendingList.length} awaiting</span>}
            </div>
            {pendingList.length === 0 ? (
              <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--text-muted)' }}>
                <CheckCircle size={32} style={{ marginBottom: 'var(--space-2)', color: 'var(--success)' }} />
                <p style={{ fontSize: 'var(--text-sm)' }}>All companies are reviewed!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {pendingList.slice(0, 6).map((c: any) => {
                  const isPending = c.verificationStatus === 'pending_review';
                  return (
                    <div key={c._id} className="dash-pending-row" onClick={() => nav(`/companies/${c._id}`)}
                      style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.15s' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Building2 size={16} style={{ color: 'var(--accent-primary)' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{c.industry || 'No industry'}</div>
                      </div>
                      <span className={`badge ${isPending ? 'badge-amber' : 'badge-cyan'}`} style={{ fontSize: 10, flexShrink: 0 }}>
                        {isPending ? <><Clock size={10} /> Review</> : <><Shield size={10} /> Verifying</>}
                      </span>
                      <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    </div>
                  );
                })}
                {pendingList.length > 6 && (
                  <button className="btn btn-ghost" style={{ fontSize: 'var(--text-xs)', justifyContent: 'center' }} onClick={() => nav('/companies')}>View all {pendingList.length} pending →</button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Recently Registered */}
        <div className="card">
          <div className="card-header">
            <span className="card-title"><Building2 size={18} /> Recently Registered</span>
            <button className="btn btn-ghost btn-sm" onClick={() => nav('/companies')}>View All →</button>
          </div>
          {recentCompanies.length === 0 ? (
            <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--text-muted)' }}>No companies yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Company</th><th>Industry</th><th>Status</th><th>Registered</th><th></th></tr>
              </thead>
              <tbody>
                {recentCompanies.map((c: any) => {
                  const vstatus = c.verificationStatus || 'pending_review';
                  const badges: Record<string, { cls: string; label: string }> = { verified: { cls: 'badge-emerald', label: 'Verified' }, pending_review: { cls: 'badge-amber', label: 'Pending' }, verification_in_progress: { cls: 'badge-cyan', label: 'Verifying' }, rejected: { cls: 'badge-rose', label: 'Rejected' } };
                  const b = badges[vstatus] || badges.pending_review;
                  return (
                    <tr key={c._id} onClick={() => nav(`/companies/${c._id}`)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Building2 size={14} style={{ color: 'var(--accent-primary)' }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 'var(--text-sm)' }}>{c.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>@{c.companyAlias}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{c.industry || '—'}</td>
                      <td><span className={`badge ${c.isBlocked ? 'badge-rose' : b.cls}`}>{c.isBlocked ? 'Blocked' : b.label}</span></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}</td>
                      <td><ArrowRight size={14} style={{ color: 'var(--text-muted)' }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
