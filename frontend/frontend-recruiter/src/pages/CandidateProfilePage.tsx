import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Clock, DollarSign, Briefcase, Star, Bell,
  GraduationCap, FolderOpen, Globe, Mail, Hash, User, Link,
  Calendar, ExternalLink, Building2, UserCheck, UserX, Mic, Award,
  MessageSquare, CheckCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { profileAPI, jobAPI, connectsAPI } from '../services/api';

const fmtDate = (d: string | Date) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : '';

export default function CandidateProfilePage() {
  const { alias } = useParams<{ alias: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const appId = searchParams.get('appId');
  const jobId = searchParams.get('jobId');
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [appStatus, setAppStatus] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [connects, setConnects] = useState<any[]>([]);

  const activeTab = location.pathname.endsWith('/connects') ? 'connects' : 'overview';
  const qp = appId && jobId ? `?appId=${appId}&jobId=${jobId}` : '';

  useEffect(() => {
    if (!alias) return;
    profileAPI.getByAlias(alias).then((r: any) => setProfile(r.data)).catch(() => toast.error('Profile not found')).finally(() => setLoading(false));
    connectsAPI.connectsByAlias(alias).then((r: any) => setConnects(r.data || [])).catch(() => {});
  }, [alias]);

  useEffect(() => {
    if (!jobId) return;
    jobAPI.applications(jobId).then((r: any) => {
      const app = (r.data || []).find((a: any) => a._id === appId);
      if (app) setAppStatus(app.status);
    }).catch(() => {});
  }, [appId, jobId]);

  const updateStatus = async (status: string) => {
    if (!jobId || !appId) return;
    setUpdating(true);
    try {
      await jobAPI.updateAppStatus(jobId, appId, status);
      setAppStatus(status);
      toast.success(`Application ${status}`);
    } catch (err: any) { toast.error(err.message); }
    finally { setUpdating(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!profile) return (
    <div className="app-content">
      <div className="empty-state">
        <div className="empty-state-title">Profile not found</div>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Back</button>
      </div>
    </div>
  );

  const p = profile;
  const currentOrg = p.experience?.find((e: any) => e.current)?.company || null;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={16} /></button>
          <h1 className="header-title">Candidate Profile</h1>
          {appStatus && <span className="badge" style={{ fontSize: 11, marginLeft: 'var(--space-2)' }}>{appStatus}</span>}
        </div>
        {appId && jobId && appStatus && !['hired', 'rejected'].includes(appStatus) && (
          <div className="header-right" style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {(appStatus === 'submitted' || appStatus === 'pending') && <>
              <button className="req-action-btn shortlist" disabled={updating} onClick={() => updateStatus('shortlisted')}><UserCheck size={14} /> Shortlist</button>
              <button className="req-action-btn reject" disabled={updating} onClick={() => updateStatus('rejected')}><UserX size={14} /> Reject</button>
            </>}
            {appStatus === 'shortlisted' && <>
              <button className="req-action-btn interview" disabled={updating} onClick={() => updateStatus('interviewing')}><Mic size={14} /> Interview</button>
              <button className="req-action-btn reject" disabled={updating} onClick={() => updateStatus('rejected')}><UserX size={14} /> Reject</button>
            </>}
            {appStatus === 'interviewing' && <>
              <button className="req-action-btn hire" disabled={updating} onClick={() => updateStatus('hired')}><Award size={14} /> Hire</button>
              <button className="req-action-btn reject" disabled={updating} onClick={() => updateStatus('rejected')}><UserX size={14} /> Reject</button>
            </>}
          </div>
        )}
      </header>

      <div className="app-content page-enter">

        {/* ── Hero card (matches candidate's pf-hero) ── */}
        <div className="pf-hero">
          <div className="pf-banner" style={p.coverPhotoUrl ? { backgroundImage: `url(${p.coverPhotoUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined} />
          <div className="pf-hero-body">
            <div className="pf-avatar-wrap">
              {p.profilePhotoUrl
                ? <img src={p.profilePhotoUrl} alt="Profile" className="pf-avatar-img" />
                : <div className="pf-avatar">{(p.name || '?').charAt(0).toUpperCase()}</div>}
            </div>
            <div className="pf-hero-main">
              <div className="pf-hero-info">
                <h2 className="pf-name">{p.name}</h2>
                {p.headline && <p className="pf-headline">{p.headline}</p>}
                <p className="pf-alias">@{p.globalAlias}{p.location ? ` · ${p.location}` : ''}</p>
                <div className="pf-hero-badges">
                  {p.isOpenToWork && <span className="badge badge-green" style={{ fontSize: 11 }}><Bell size={10} /> Open to Work</span>}
                  {currentOrg && <span className="badge badge-blue" style={{ fontSize: 11 }}><Building2 size={10} /> {currentOrg}</span>}
                  {p.noticePeriodDays > 0 && <span className="badge badge-orange" style={{ fontSize: 11 }}><Clock size={10} /> {p.noticePeriodDays}d notice</span>}
                </div>
              </div>
              <div className="pf-hero-stats">
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--accent-secondary)' }}>{p.trustScore || 0}</div><div className="pf-stat-label">Trust</div></div>
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--info)' }}>{p.experienceYears || 0}y</div><div className="pf-stat-label">Exp</div></div>
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--success)' }}>{p.skills?.length || 0}</div><div className="pf-stat-label">Skills</div></div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs: Overview / Connects ── */}
        <div className="ap-tabs" style={{ margin: '0 0 var(--space-4) 0', padding: 0, background: 'none', borderBottom: 'none', width: 'fit-content' }}>
          <button className={`ap-tab${activeTab === 'overview' ? ' active' : ''}`} style={{ fontSize: 'var(--text-sm)' }} onClick={() => navigate(`/talent-pool/${alias}/overview${qp}`)}>
            Overview
          </button>
          <button className={`ap-tab${activeTab === 'connects' ? ' active' : ''}`} style={{ fontSize: 'var(--text-sm)' }} onClick={() => navigate(`/talent-pool/${alias}/connects${qp}`)}>
            Connects <span className="ap-tab-count">{connects.length}</span>
          </button>
        </div>

        {/* ═══ Overview Tab ═══ */}
        {activeTab === 'overview' && (
        <div className="pf-grid">
          {/* LEFT — main content */}
          <div className="pf-main">

            {/* About */}
            {p.bio && (
              <div className="pf-block">
                <div className="pf-block-header"><h3 className="pf-block-title"><User size={16} /> About</h3></div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{p.bio}</p>
              </div>
            )}

            {/* Experience */}
            {p.experience?.length > 0 && (
              <div className="pf-block">
                <div className="pf-block-header"><h3 className="pf-block-title"><Briefcase size={16} /> Experience</h3></div>
                <div className="pf-timeline">
                  {p.experience.map((exp: any) => (
                    <div key={exp._id || exp.company + exp.title} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--accent-primary)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-title">{exp.title}</div>
                        <div className="pf-tl-sub">{exp.company}{exp.location ? ` · ${exp.location}` : ''}</div>
                        <div className="pf-tl-date"><Calendar size={10} /> {fmtDate(exp.startDate)} — {exp.current ? 'Present' : fmtDate(exp.endDate)}</div>
                        {exp.description && <p className="pf-tl-desc">{exp.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {p.education?.length > 0 && (
              <div className="pf-block">
                <div className="pf-block-header"><h3 className="pf-block-title"><GraduationCap size={16} /> Education</h3></div>
                <div className="pf-timeline">
                  {p.education.map((edu: any) => (
                    <div key={edu._id || edu.institution + edu.degree} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--info)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-title">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</div>
                        <div className="pf-tl-sub">{edu.institution}</div>
                        <div className="pf-tl-date"><Calendar size={10} /> {fmtDate(edu.startDate)} — {edu.endDate ? fmtDate(edu.endDate) : 'Present'}{edu.grade ? ` · ${edu.grade}` : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects */}
            {p.projects?.length > 0 && (
              <div className="pf-block">
                <div className="pf-block-header"><h3 className="pf-block-title"><FolderOpen size={16} /> Projects</h3></div>
                <div className="pf-timeline">
                  {p.projects.map((proj: any) => (
                    <div key={proj._id || proj.name} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--accent-secondary)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-title">{proj.name}</div>
                        {proj.description && <p className="pf-tl-desc">{proj.description}</p>}
                        {proj.url && <a href={proj.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: 3 }}><ExternalLink size={11} /> View</a>}
                        {proj.skills?.length > 0 && <div className="skill-chips" style={{ marginTop: 'var(--space-2)' }}>{proj.skills.map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT — sidebar */}
          <div className="pf-sidebar">

            {/* Skills */}
            {p.skills?.length > 0 && (
              <div className="pf-side-block">
                <h3 className="pf-block-title"><Star size={16} /> Skills</h3>
                <div className="pf-chips">
                  {p.skills.map((s: string) => <span key={s} className="skill-chip">{s}</span>)}
                </div>
              </div>
            )}

            {/* Preferences */}
            {(p.salaryExpectation > 0 || p.noticePeriodDays > 0 || p.preferredLocations?.length > 0) && (
              <div className="pf-side-block">
                <h3 className="pf-block-title"><MapPin size={16} /> Preferences</h3>
                {p.salaryExpectation > 0 && (
                  <div className="pf-pref-row"><DollarSign size={13} /><div><div className="pf-pref-label">Salary Expectation</div><div className="pf-pref-value">{p.salaryExpectation?.toLocaleString()} {p.salaryCurrency || 'USD'}</div></div></div>
                )}
                {p.noticePeriodDays > 0 && (
                  <div className="pf-pref-row"><Clock size={13} /><div><div className="pf-pref-label">Notice Period</div><div className="pf-pref-value">{p.noticePeriodDays} days</div></div></div>
                )}
                {p.preferredLocations?.length > 0 && (
                  <div className="pf-pref-row"><Globe size={13} /><div><div className="pf-pref-label">Preferred Locations</div><div className="pf-pref-value">{p.preferredLocations.join(', ')}</div></div></div>
                )}
              </div>
            )}

            {/* Social Links */}
            {p.socialLinks && Object.values(p.socialLinks).some((v: any) => v) && (
              <div className="pf-side-block">
                <h3 className="pf-block-title"><Link size={16} /> Links</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {[{ key: 'linkedin', label: 'LinkedIn', prefix: 'https://linkedin.com/in/' },
                    { key: 'github', label: 'GitHub', prefix: 'https://github.com/' },
                    { key: 'leetcode', label: 'LeetCode', prefix: 'https://leetcode.com/u/' },
                    { key: 'codeforces', label: 'Codeforces', prefix: 'https://codeforces.com/profile/' },
                    { key: 'codechef', label: 'CodeChef', prefix: 'https://codechef.com/users/' },
                  ].filter(({ key }) => p.socialLinks[key]).map(({ key, label, prefix }) => (
                    <a key={key} href={`${prefix}${p.socialLinks[key]}`} target="_blank" rel="noopener noreferrer" className="pf-social-link">
                      <ExternalLink size={12} /> {label}: <strong>{p.socialLinks[key]}</strong>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Contact info */}
            {p.email && (
              <div className="pf-side-block">
                <h3 className="pf-block-title"><Mail size={16} /> Contact</h3>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{p.email}</div>
              </div>
            )}
          </div>
        </div>
        )}

        {/* ═══ Connects Tab ═══ */}
        {activeTab === 'connects' && (
          connects.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-8) var(--space-4)', maxWidth: 400, margin: '0 auto' }}>
              <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-full)', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)' }}>
                <MessageSquare size={24} style={{ color: 'var(--text-tertiary)' }} />
              </div>
              <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, margin: '0 0 var(--space-2)' }}>No connects yet</h3>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)', lineHeight: 1.5, margin: 0 }}>Once this candidate posts a connect, it will appear here.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 'var(--space-3)', maxWidth: 720 }}>
              {connects.map((cn: any) => {
                const title = cn.createdAt
                  ? new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                  : 'Connect';
                const preview = cn.reflectPast?.[0]?.body || cn.comment || '';
                const dateStr = cn.createdAt
                  ? new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                  : '';
                return (
                  <div key={cn._id} className="card" style={{ cursor: 'pointer', transition: 'border-color var(--transition-fast)' }} onClick={() => navigate(`/talent-pool/${alias}/connects/${cn._id}`)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                          <MessageSquare size={14} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                          <h3 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, margin: 0 }}>{title}</h3>
                        </div>
                        {cn.period && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginBottom: 'var(--space-2)' }}>{cn.period}{dateStr ? ` · ${dateStr}` : ''}</div>}
                        {!cn.period && dateStr && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginBottom: 'var(--space-2)' }}>{dateStr}</div>}
                        {preview && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>{preview}</p>}
                      </div>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-primary)', fontWeight: 500, whiteSpace: 'nowrap', marginTop: 2 }}>View →</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </>
  );
}
