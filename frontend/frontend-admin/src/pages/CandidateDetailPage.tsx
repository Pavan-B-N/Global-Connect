import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Shield, ShieldOff, Star, Briefcase, Calendar, Hash, Mail, MapPin, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const [candidate, setCandidate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => { if (id) load(); }, [id]);
  const load = () => { adminAPI.candidateDetail(id!).then(setCandidate).catch(() => { toast.error('Candidate not found'); nav('/candidates'); }).finally(() => setLoading(false)); };

  const toggleBlock = async () => {
    setToggling(true);
    try {
      const updated = await adminAPI.toggleBlockCandidate(id!);
      setCandidate((prev: any) => ({ ...prev, isBlocked: updated.isBlocked, isActive: updated.isActive }));
      toast.success(updated.isBlocked ? 'Candidate blocked' : 'Candidate unblocked');
    } catch { toast.error('Failed to toggle block status'); }
    finally { setToggling(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!candidate) return null;

  const d = candidate;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><button className="detail-back" onClick={() => nav('/candidates')}><ArrowLeft size={18} /> Back to Candidates</button></div>
      </header>
      <div className="app-content page-enter">
        {d.isBlocked && (
          <div className="profile-blocked-banner"><AlertTriangle size={18} /> This candidate account is currently blocked. All profile data is preserved below.</div>
        )}

        {/* LinkedIn-style profile card */}
        <div className="profile-card">
          <div className="profile-banner"><div className="profile-banner-pattern" /></div>
          <div className="profile-main">
            <div className="profile-top">
              <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-end' }}>
                <div className="profile-avatar"><div className="profile-avatar-inner"><User size={40} style={{ color: 'var(--accent-primary)' }} /></div></div>
                <div className="profile-identity" style={{ paddingBottom: 'var(--space-2)' }}>
                  <h1 className="profile-name">{d.name || 'Unnamed Candidate'}</h1>
                  {d.globalAlias && <p className="profile-alias">@{d.globalAlias}</p>}
                  <p className="profile-headline">
                    {d.experience != null ? `${d.experience} years experience` : 'Candidate'}
                    {d.location ? ` · ${d.location}` : ''}
                    {d.openToWork ? ' · Open to Work' : ''}
                  </p>
                  <div className="profile-status-row">
                    <span className={`badge ${!d.isBlocked ? 'badge-emerald' : 'badge-rose'}`}>{!d.isBlocked ? 'Active' : 'Blocked'}</span>
                    {d.trustScore != null && <span className="badge badge-cyan" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Star size={12} /> Trust Score: {d.trustScore}</span>}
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

        {/* About section */}
        <div className="profile-section">
          <h3 className="profile-section-title"><Info size={16} /> About</h3>
          <div className="profile-info-grid">
            <div className="profile-info-item"><div className="profile-info-icon"><Mail size={16} /></div><div><div className="profile-info-label">Email</div><div className="profile-info-value">{d.email || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Hash size={16} /></div><div><div className="profile-info-label">Global Alias</div><div className="profile-info-value" style={{ fontFamily: 'var(--font-mono)' }}>{d.globalAlias || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Star size={16} /></div><div><div className="profile-info-label">Trust Score</div><div className="profile-info-value" style={{ color: 'var(--accent-primary)', fontSize: 'var(--text-lg)' }}>{d.trustScore ?? '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Briefcase size={16} /></div><div><div className="profile-info-label">Experience</div><div className="profile-info-value">{d.experience != null ? `${d.experience} years` : '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><MapPin size={16} /></div><div><div className="profile-info-label">Location</div><div className="profile-info-value">{d.location || '—'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><CheckCircle size={16} /></div><div><div className="profile-info-label">Open to Work</div><div className="profile-info-value">{d.openToWork ? 'Yes' : 'No'}</div></div></div>
            <div className="profile-info-item"><div className="profile-info-icon"><Calendar size={16} /></div><div><div className="profile-info-label">Joined</div><div className="profile-info-value">{d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</div></div></div>
          </div>
        </div>

        {/* Skills section */}
        {d.skills?.length > 0 && (
          <div className="profile-section">
            <h3 className="profile-section-title">Skills</h3>
            <div className="skill-chips">
              {d.skills.map((s: string) => <span key={s} className="skill-chip">{s}</span>)}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
