import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserCheck, Shield, ShieldOff, Building2, Calendar, Hash, Mail, AlertTriangle, Info } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RecruiterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const [recruiter, setRecruiter] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => { if (id) load(); }, [id]);
  const load = () => { adminAPI.recruiterDetail(id!).then(setRecruiter).catch(() => { toast.error('Recruiter not found'); nav('/recruiters'); }).finally(() => setLoading(false)); };

  const toggleBlock = async () => {
    setToggling(true);
    try {
      const updated = await adminAPI.toggleBlockRecruiter(id!);
      setRecruiter((prev: any) => ({ ...prev, isBlocked: updated.isBlocked, isActive: updated.isActive }));
      toast.success(updated.isBlocked ? 'Recruiter blocked' : 'Recruiter unblocked');
    } catch { toast.error('Failed to toggle block status'); }
    finally { setToggling(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!recruiter) return null;

  const d = recruiter;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><button className="detail-back" onClick={() => nav('/recruiters')}><ArrowLeft size={18} /> Back to Recruiters</button></div>
      </header>
      <div className="app-content page-enter">
        {d.isBlocked && (
          <div className="profile-blocked-banner"><AlertTriangle size={18} /> This recruiter account is currently blocked. All profile data is preserved below.</div>
        )}

        <div className="profile-card">
          <div className="profile-banner"><div className="profile-banner-pattern" /></div>
          <div className="profile-main">
            <div className="profile-top">
              <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-end' }}>
                <div className="profile-avatar"><div className="profile-avatar-inner"><UserCheck size={40} style={{ color: 'var(--accent-primary)' }} /></div></div>
                <div className="profile-identity" style={{ paddingBottom: 'var(--space-2)' }}>
                  <h1 className="profile-name">{d.name || 'Unnamed Recruiter'}</h1>
                  {d.recruiterAlias && <p className="profile-alias">@{d.recruiterAlias}</p>}
                  <p className="profile-headline">Recruiter{d.companyName ? ` at ${d.companyName}` : d.companyAlias ? ` at ${d.companyAlias}` : ''}</p>
                  <div className="profile-status-row">
                    <span className={`badge ${!d.isBlocked ? 'badge-emerald' : 'badge-rose'}`}>{!d.isBlocked ? 'Active' : 'Blocked'}</span>
                  </div>
                </div>
              </div>
              <div className="profile-actions">
                <button className={`btn ${d.isBlocked ? 'btn-success' : 'btn-danger'}`} onClick={toggleBlock} disabled={toggling}>
                  {d.isBlocked ? <><Shield size={16} /> Unblock</> : <><ShieldOff size={16} /> Block</>}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-section">
          <h3 className="profile-section-title"><Info size={16} /> Recruiter Details</h3>
          <div className="profile-info-grid">
            <div className="profile-info-item"><div className="profile-info-icon"><Mail size={16} /></div><div><div className="profile-info-label">Email</div><div className="profile-info-value">{d.email || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Hash size={16} /></div><div><div className="profile-info-label">Recruiter Alias</div><div className="profile-info-value" style={{ fontFamily: 'var(--font-mono)' }}>{d.recruiterAlias || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Building2 size={16} /></div><div><div className="profile-info-label">Company</div><div className="profile-info-value">{d.companyName || d.companyAlias || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Calendar size={16} /></div><div><div className="profile-info-label">Joined</div><div className="profile-info-value">{d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</div></div></div>
          </div>
        </div>
      </div>
    </>
  );
}
