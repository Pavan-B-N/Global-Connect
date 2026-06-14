import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, CheckCircle, XCircle, Clock, Building2, User } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RecruiterRequestsPage() {
  const nav = useNavigate();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  const load = () => { adminAPI.recruiterRequests().then(d => setRequests(d || [])).catch(() => toast.error('Failed to load')).finally(() => setLoading(false)); };

  const pending = requests.filter((r: any) => r.status === 'pending');
  const resolved = requests.filter((r: any) => r.status !== 'pending');

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Recruiter Requests</h1>{pending.length > 0 && <span className="badge badge-amber" style={{ marginLeft: 12 }}>{pending.length} pending</span>}</div>
      </header>
      <div className="app-content page-enter">
        {requests.length === 0 && <div className="empty-state"><ClipboardList size={48} /><h3>No recruiter requests</h3><p style={{ color: 'var(--text-muted)' }}>When companies request new recruiter accounts, they'll appear here.</p></div>}

        {pending.length > 0 && (
          <section style={{ marginBottom: 'var(--space-6)' }}>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}><Clock size={20} style={{ color: 'var(--warning)' }} /> Pending Requests ({pending.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {pending.map((r: any) => (
                <div key={r._id} className="card card-clickable" style={{ borderLeft: '4px solid var(--warning)' }} onClick={() => nav(`/recruiter-requests/${r._id}`)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Building2 size={22} style={{ color: 'var(--accent-primary)' }} />
                      </div>
                      <div>
                        <h3 style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--accent-primary)' }}>{r.companyName}</h3>
                        <p style={{ color: 'var(--text-primary)', fontSize: 'var(--text-sm)', fontWeight: 500 }}>{r.requestedName}</p>
                        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>{r.requestedRole} · {r.department}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</span>
                      <button className="btn btn-primary" style={{ fontSize: 'var(--text-xs)' }} onClick={e => { e.stopPropagation(); nav(`/recruiter-requests/${r._id}`); }}>Review →</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {resolved.length > 0 && (
          <section>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, marginBottom: 'var(--space-4)' }}>Resolved ({resolved.length})</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {resolved.map((r: any) => (
                <div key={r._id} className="card card-clickable" style={{ opacity: 0.7, padding: 'var(--space-3) var(--space-4)' }} onClick={() => nav(`/recruiter-requests/${r._id}`)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--surface-1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><User size={16} style={{ color: 'var(--text-muted)' }} /></div>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{r.companyName}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', marginLeft: 8 }}>{r.requestedName} · {r.requestedRole}</span>
                      </div>
                    </div>
                    <span className={`badge ${r.status === 'approved' ? 'badge-emerald' : 'badge-rose'}`}>{r.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
