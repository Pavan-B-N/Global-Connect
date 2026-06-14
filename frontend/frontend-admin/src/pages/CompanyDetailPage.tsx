import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Shield, ShieldOff, Calendar, Globe, Users, Hash, CheckCircle, AlertTriangle, Info, MapPin, Phone, Mail, FileText, Upload, X, Edit3, Save, GitBranch, Clock, Eye, Trash2, Image, Search, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { adminAPI, photoUrl, assetUrl } from '../services/api';
import toast from 'react-hot-toast';

const TABS = ['Overview', 'Verification', 'Documents', 'Branches'] as const;
const VSTATUS: Record<string, { label: string; badge: string; icon: any }> = {
  pending_review: { label: 'Pending Review', badge: 'badge-amber', icon: Clock },
  verification_in_progress: { label: 'Verification In Progress', badge: 'badge-cyan', icon: Shield },
  verified: { label: 'Verified', badge: 'badge-emerald', icon: CheckCircle },
  rejected: { label: 'Rejected', badge: 'badge-rose', icon: AlertTriangle },
};
const DOC_CATEGORIES: Record<string, { label: string; color: string }> = {
  registration: { label: 'Registration', color: 'cyan' },
  tax: { label: 'Tax Document', color: 'amber' },
  license: { label: 'License', color: 'emerald' },
  identity: { label: 'ID Proof', color: 'violet' },
  address_proof: { label: 'Address Proof', color: 'blue' },
  photo: { label: 'Photo', color: 'rose' },
  other: { label: 'Other', color: 'slate' },
};

export default function CompanyDetailPage() {
  const { id, tab: tabParam } = useParams<{ id: string; tab?: string }>();
  const nav = useNavigate();
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const resolvedTab = (TABS as readonly string[]).includes(tabParam?.charAt(0).toUpperCase() + (tabParam?.slice(1) || '') || '') ? (tabParam!.charAt(0).toUpperCase() + tabParam!.slice(1)) as typeof TABS[number] : 'Overview';
  const tab = resolvedTab;
  const setTab = (t: typeof TABS[number]) => nav(`/companies/${id}/${t.toLowerCase()}`, { replace: true });
  const [editing, setEditing] = useState<'details' | 'address' | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [vNotes, setVNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [branchSearch, setBranchSearch] = useState('');
  const [expandedBranch, setExpandedBranch] = useState<string | null>(null);
  const [docCategory, setDocCategory] = useState('registration');
  const docFileRef = useRef<HTMLInputElement>(null);

  // Tab-specific data
  const [tabData, setTabData] = useState<any>(null);
  const [tabLoading, setTabLoading] = useState(false);
  const loadedTabs = useRef<Set<string>>(new Set());

  // Load overview (lightweight)
  useEffect(() => { if (id) loadOverview(); }, [id]);
  const loadOverview = () => {
    adminAPI.companyDetail(id!).then(d => { setCompany(d); setVNotes(d.verificationNotes || ''); }).catch(() => { toast.error('Company not found'); nav('/'); }).finally(() => setLoading(false));
  };

  // Load tab data on tab switch
  useEffect(() => {
    if (!id || tab === 'Overview' || loadedTabs.current.has(tab)) return;
    setTabLoading(true);
    const fetcher = tab === 'Verification' ? adminAPI.companyVerification
      : tab === 'Documents' ? adminAPI.companyDocuments
      : tab === 'Branches' ? adminAPI.companyBranches
      : null;
    if (!fetcher) return;
    fetcher(id).then(d => {
      setTabData((prev: any) => ({ ...prev, [tab]: d }));
      loadedTabs.current.add(tab);
    }).catch(() => toast.error(`Failed to load ${tab.toLowerCase()}`)).finally(() => setTabLoading(false));
  }, [tab, id]);

  const toggleBlock = async () => {
    setToggling(true);
    try { const updated = await adminAPI.toggleBlockCompany(id!); setCompany((prev: any) => ({ ...prev, isBlocked: updated.isBlocked })); toast.success(updated.isBlocked ? 'Blocked' : 'Unblocked'); loadOverview(); }
    catch { toast.error('Failed'); } finally { setToggling(false); }
  };

  const startEdit = (section: 'details' | 'address') => {
    if (section === 'details') {
      setEditForm({ name: company.name, industry: company.industry, registrationNumber: company.registrationNumber || '', website: company.website || '', phone: company.phone || '', contactEmail: company.contactEmail || '' });
    } else {
      setEditForm({ address: { ...(company.address || {}) } });
    }
    setEditing(section);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const payload = editing === 'address' ? { address: editForm.address } : editForm;
      const updated = await adminAPI.updateCompany(id!, payload);
      setCompany((p: any) => ({ ...p, ...updated }));
      setEditing(null);
      toast.success(editing === 'address' ? 'Address updated' : 'Details updated');
    } catch { toast.error('Save failed'); } finally { setSaving(false); }
  };

  const updateVerification = async (status: string) => {
    try {
      const updated = await adminAPI.updateVerification(id!, { status, notes: vNotes });
      setCompany((p: any) => ({ ...p, verificationStatus: updated.verificationStatus, isVerified: updated.isVerified, verifiedAt: updated.verifiedAt }));
      // Refresh verification tab data
      loadedTabs.current.delete('Verification');
      adminAPI.companyVerification(id!).then(d => {
        setTabData((prev: any) => ({ ...prev, Verification: d }));
        loadedTabs.current.add('Verification');
      });
      toast.success(`Status → ${VSTATUS[status]?.label}`);
    } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Failed'); }
  };

  const uploadDocs = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach(f => fd.append('documents', f));
      fd.append('category', docCategory);
      const docs = await adminAPI.uploadCompanyDocs(id!, fd);
      setTabData((prev: any) => ({ ...prev, Documents: docs }));
      setCompany((p: any) => ({ ...p, docCount: (docs || []).length }));
      toast.success(`${files.length} document(s) uploaded as ${DOC_CATEGORIES[docCategory]?.label || docCategory}`);
    } catch { toast.error('Upload failed'); } finally { setUploading(false); }
  };

  const deleteDoc = async (docId: string) => {
    try { await adminAPI.deleteCompanyDoc(id!, docId); setTabData((prev: any) => ({ ...prev, Documents: (prev?.Documents || []).filter((d: any) => d._id !== docId) })); setCompany((p: any) => ({ ...p, docCount: Math.max(0, (p.docCount || 1) - 1) })); toast.success('Document deleted'); }
    catch { toast.error('Delete failed'); }
  };

  const setPrimary = async (branchId: string) => {
    try {
      const branches = await adminAPI.setPrimaryBranch(id!, branchId);
      setTabData((prev: any) => ({ ...prev, Branches: branches }));
      toast.success('Primary branch updated');
    } catch { toast.error('Failed to set primary branch'); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!company) return null;
  const d = company;
  const vs = VSTATUS[d.verificationStatus] || VSTATUS.pending_review;
  const VIcon = vs.icon;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><button className="detail-back" onClick={() => nav('/')}><ArrowLeft size={18} /> Back to Companies</button></div>
        {/* URL updates on tab change via /companies/:id/:tab */}
      </header>
      <div className="app-content page-enter">
        {d.isBlocked && <div className="profile-blocked-banner"><AlertTriangle size={18} /> This company is currently blocked.</div>}

        {/* Profile Header */}
        <div className="profile-card">
          <div className="profile-banner"><div className="profile-banner-pattern" /></div>
          <div className="profile-main">
            <div className="profile-top">
              <div style={{ display: 'flex', gap: 'var(--space-5)', alignItems: 'flex-start' }}>
                <div className="company-logo-frame">
                  {d.thumbnail?.filename ? (
                    <img src={d.thumbnail.url ? assetUrl(d.thumbnail.url) : photoUrl('thumbnails', id!, d.thumbnail.filename)} alt={d.name} className="company-logo-img" />
                  ) : (
                    <div className="company-logo-placeholder"><Building2 size={36} /></div>
                  )}
                </div>
                <div className="profile-identity" style={{ paddingTop: 'var(--space-1)' }}>
                  <h1 className="profile-name">{d.name}</h1>
                  <p className="profile-alias">@{d.companyAlias}</p>
                  <p className="profile-headline">{d.industry}{d.recruiterCount != null ? ` · ${d.recruiterCount} recruiter${d.recruiterCount !== 1 ? 's' : ''}` : ''}{d.jobCount ? ` · ${d.jobCount} job${d.jobCount !== 1 ? 's' : ''}` : ''}</p>
                  <div className="profile-status-row">
                    <span className={`badge ${d.isBlocked ? 'badge-rose' : vs.badge}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><VIcon size={12} /> {d.isBlocked ? 'Blocked' : vs.label}</span>
                  </div>
                </div>
              </div>
              <div className="profile-actions">
                <button className={`btn ${d.isBlocked ? 'btn-success' : 'btn-danger'}`} onClick={toggleBlock} disabled={toggling}>{d.isBlocked ? <><Shield size={16} /> Unblock</> : <><ShieldOff size={16} /> Block</>}</button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tab-bar" style={{ marginTop: 'var(--space-4)' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} className={`tab-btn${tab === t ? ' active' : ''}`}>{t}
              {t === 'Documents' && d.docCount ? <span className="badge badge-cyan" style={{ fontSize: 10 }}>{d.docCount}</span> : null}
              {t === 'Branches' && d.branchCount ? <span className="badge badge-cyan" style={{ fontSize: 10 }}>{d.branchCount}</span> : null}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'Overview' && (
          <>
            <div style={{ marginBottom: 'var(--space-5)' }}>
              <div className="section-header-row">
                <h3 className="profile-section-title"><Info size={16} /> Company Details</h3>
                {editing !== 'details' && <button className="btn-inline-edit" onClick={() => startEdit('details')}><Edit3 size={14} /> Edit</button>}
              </div>
              {editing === 'details' ? (
                <div className="inline-edit-form">
                  <div className="form-group"><label className="form-label">Company Name</label><input className="form-input" value={editForm.name} onChange={e => setEditForm((p: any) => ({ ...p, name: e.target.value }))} /></div>
                  <div className="inline-edit-grid">
                    <div className="form-group"><label className="form-label">Industry</label><input className="form-input" value={editForm.industry} onChange={e => setEditForm((p: any) => ({ ...p, industry: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Registration No.</label><input className="form-input" value={editForm.registrationNumber} onChange={e => setEditForm((p: any) => ({ ...p, registrationNumber: e.target.value }))} /></div>
                  </div>
                  <div className="form-group"><label className="form-label">Website</label><input className="form-input" value={editForm.website} onChange={e => setEditForm((p: any) => ({ ...p, website: e.target.value }))} /></div>
                  <div className="inline-edit-grid">
                    <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone} onChange={e => setEditForm((p: any) => ({ ...p, phone: e.target.value }))} /></div>
                    <div className="form-group"><label className="form-label">Contact Email</label><input className="form-input" value={editForm.contactEmail} onChange={e => setEditForm((p: any) => ({ ...p, contactEmail: e.target.value }))} /></div>
                  </div>
                  <div className="inline-edit-actions">
                    <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={saveEdit} disabled={saving}>{saving ? 'Saving...' : <><Save size={16} /> Save</>}</button>
                  </div>
                </div>
              ) : (
                <div className="profile-info-grid">
                  <div className="profile-info-item"><div className="profile-info-icon"><Hash size={16} /></div><div><div className="profile-info-label">Alias</div><div className="profile-info-value" style={{ fontFamily: 'var(--font-mono)' }}>{d.companyAlias}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Globe size={16} /></div><div><div className="profile-info-label">Industry</div><div className="profile-info-value">{d.industry || '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><FileText size={16} /></div><div><div className="profile-info-label">Registration No.</div><div className="profile-info-value">{d.registrationNumber || '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Globe size={16} /></div><div><div className="profile-info-label">Website</div><div className="profile-info-value">{d.website ? <a href={d.website} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>{d.website}</a> : '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Phone size={16} /></div><div><div className="profile-info-label">Phone</div><div className="profile-info-value">{d.phone || '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Mail size={16} /></div><div><div className="profile-info-label">Contact Email</div><div className="profile-info-value">{d.contactEmail || '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Calendar size={16} /></div><div><div className="profile-info-label">Registered</div><div className="profile-info-value">{d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</div></div></div>
                  <div className="profile-info-item"><div className="profile-info-icon"><Users size={16} /></div><div><div className="profile-info-label">Recruiters</div><div className="profile-info-value">{d.recruiterCount ?? 0}</div></div></div>
                </div>
              )}
            </div>

            {d.address && (d.address.street || d.address.city || d.address.country) ? (
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <div className="section-header-row">
                  <h3 className="profile-section-title"><MapPin size={16} /> Registered Address</h3>
                  {editing !== 'address' && <button className="btn-inline-edit" onClick={() => startEdit('address')}><Edit3 size={14} /> Edit</button>}
                </div>
                {editing === 'address' ? (
                  <div className="inline-edit-form">
                    <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={editForm.address?.street || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, street: e.target.value } }))} /></div>
                    <div className="inline-edit-grid">
                      <div className="form-group"><label className="form-label">City</label><input className="form-input" value={editForm.address?.city || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, city: e.target.value } }))} /></div>
                      <div className="form-group"><label className="form-label">State</label><input className="form-input" value={editForm.address?.state || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, state: e.target.value } }))} /></div>
                    </div>
                    <div className="inline-edit-grid">
                      <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={editForm.address?.country || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, country: e.target.value } }))} /></div>
                      <div className="form-group"><label className="form-label">ZIP Code</label><input className="form-input" value={editForm.address?.zipCode || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, zipCode: e.target.value } }))} /></div>
                    </div>
                    <div className="inline-edit-actions">
                      <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                      <button className="btn btn-primary" onClick={saveEdit} disabled={saving}>{saving ? 'Saving...' : <><Save size={16} /> Save</>}</button>
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {[d.address.street, d.address.city, d.address.state, d.address.zipCode, d.address.country].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <div className="section-header-row">
                  <h3 className="profile-section-title"><MapPin size={16} /> Registered Address</h3>
                  {editing !== 'address' && <button className="btn-inline-edit" onClick={() => startEdit('address')}><Edit3 size={14} /> Add</button>}
                </div>
                {editing === 'address' ? (
                  <div className="inline-edit-form">
                    <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={editForm.address?.street || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, street: e.target.value } }))} /></div>
                    <div className="inline-edit-grid">
                      <div className="form-group"><label className="form-label">City</label><input className="form-input" value={editForm.address?.city || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, city: e.target.value } }))} /></div>
                      <div className="form-group"><label className="form-label">State</label><input className="form-input" value={editForm.address?.state || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, state: e.target.value } }))} /></div>
                    </div>
                    <div className="inline-edit-grid">
                      <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={editForm.address?.country || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, country: e.target.value } }))} /></div>
                      <div className="form-group"><label className="form-label">ZIP Code</label><input className="form-input" value={editForm.address?.zipCode || ''} onChange={e => setEditForm((p: any) => ({ ...p, address: { ...p.address, zipCode: e.target.value } }))} /></div>
                    </div>
                    <div className="inline-edit-actions">
                      <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                      <button className="btn btn-primary" onClick={saveEdit} disabled={saving}>{saving ? 'Saving...' : <><Save size={16} /> Save</>}</button>
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>No address added yet.</p>
                )}
              </div>
            )}

          </>
        )}

        {/* Verification Tab */}
        {tab === 'Verification' && (() => {
          if (tabLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}><div className="spinner" /></div>;
          const vData = tabData?.Verification || {};
          const vStatus = vData.verificationStatus || d.verificationStatus;
          const steps = ['pending_review', 'verification_in_progress', 'verified'] as const;
          const currentIdx = steps.indexOf(vStatus as any);
          const isRejected = vStatus === 'rejected';
          const isVerified = vStatus === 'verified';
          const history: any[] = vData.verificationHistory || [];
          return (
            <>
              {/* Status + Stepper */}
              <div className="verify-section" style={{ marginBottom: 'var(--space-5)' }}>
                <h3 className="profile-section-title" style={{ margin: 0, marginBottom: 'var(--space-5)' }}><Shield size={16} /> Verification Workflow</h3>

                <div className="verify-stepper">
                  {steps.map((s, i) => {
                    const st = VSTATUS[s]; const StIcon = st.icon;
                    const isComplete = !isRejected && currentIdx > i;
                    const isCurrent = !isRejected && currentIdx === i;
                    const cls = isComplete ? 'complete' : isCurrent ? 'current' : 'pending';
                    return (
                      <div key={s} className="verify-step-wrapper" style={{ flex: i < steps.length - 1 ? 1 : 'none' }}>
                        <div className={`verify-step ${cls}`}>
                          <div className="verify-circle">
                            {isComplete ? <CheckCircle size={18} /> : <StIcon size={18} />}
                          </div>
                          <div className="verify-step-text">
                            <span className="verify-step-label">{st.label}</span>
                            <span className="verify-step-num">Step {i + 1}</span>
                          </div>
                        </div>
                        {i < steps.length - 1 && <div className={`verify-connector ${isComplete ? 'complete' : ''}`} />}
                      </div>
                    );
                  })}
                </div>

                {isRejected && (
                  <div className="verify-rejected-banner">
                    <AlertTriangle size={16} />
                    <div>
                      <span className="verify-rejected-title">Company Rejected</span>
                      <span className="verify-rejected-sub">This company did not pass verification. You can reopen the review if needed.</span>
                    </div>
                  </div>
                )}

                {isVerified && vData.verifiedAt && (
                  <div className="verify-verified-banner">
                    <CheckCircle size={16} />
                    <div>
                      <span className="verify-verified-title">Verified</span>
                      <span className="verify-verified-sub">Verified on {new Date(vData.verifiedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                  </div>
                )}

                {!isVerified && (
                  <>
                    <div className="verify-notes-group">
                      <label className="form-label">Verification Notes</label>
                      <textarea className="form-input" rows={3} value={vNotes} onChange={e => setVNotes(e.target.value)} placeholder="Add notes about calls, site visits, document checks…" />
                    </div>
                    <div className="verify-actions">
                      {vStatus === 'pending_review' && (
                        <>
                          <button className="btn btn-primary verify-btn-main" onClick={() => updateVerification('verification_in_progress')}><Shield size={16} /> Start Verification</button>
                          <button className="btn btn-ghost verify-btn-reject" onClick={() => updateVerification('rejected')}><AlertTriangle size={14} /> Reject</button>
                        </>
                      )}
                      {vStatus === 'verification_in_progress' && (
                        <>
                          <button className="btn btn-success verify-btn-main" onClick={() => updateVerification('verified')}><CheckCircle size={16} /> Mark as Verified</button>
                          <button className="btn btn-ghost verify-btn-reject" onClick={() => updateVerification('rejected')}><AlertTriangle size={14} /> Reject</button>
                        </>
                      )}
                      {vStatus === 'rejected' && (
                        <button className="btn btn-secondary" onClick={() => updateVerification('pending_review')}><Clock size={16} /> Reopen Review</button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Audit Trail / Tracers */}
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <h3 className="profile-section-title" style={{ margin: 0, marginBottom: 'var(--space-4)' }}><Clock size={16} /> Audit Trail</h3>
                {history.length === 0 ? (
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>No history recorded yet.</p>
                ) : (
                  <div className="tracer-timeline">
                    {[...history].reverse().map((evt: any, i: number) => {
                      const isFirst = i === 0;
                      const actionLower = (evt.action || '').toLowerCase();
                      const dotClass = actionLower.includes('verified') ? 'tracer-dot-success'
                        : actionLower.includes('reject') ? 'tracer-dot-danger'
                        : actionLower.includes('block') ? 'tracer-dot-danger'
                        : actionLower.includes('unblock') ? 'tracer-dot-success'
                        : actionLower.includes('started') || actionLower.includes('verification') ? 'tracer-dot-info'
                        : 'tracer-dot-default';
                      return (
                        <div key={evt._id || i} className={`tracer-item${isFirst ? ' tracer-item-latest' : ''}`}>
                          <div className="tracer-line-col">
                            <div className={`tracer-dot ${dotClass}`} />
                            {i < history.length - 1 && <div className="tracer-line" />}
                          </div>
                          <div className="tracer-content">
                            <div className="tracer-action">{evt.action}</div>
                            <div className="tracer-meta">
                              {evt.from && evt.to && (
                                <span className="tracer-transition">
                                  <span className="tracer-status-chip">{VSTATUS[evt.from]?.label || evt.from}</span>
                                  <span className="tracer-arrow">→</span>
                                  <span className="tracer-status-chip">{VSTATUS[evt.to]?.label || evt.to}</span>
                                </span>
                              )}
                            </div>
                            {evt.notes && <p className="tracer-notes">{evt.notes}</p>}
                            <div className="tracer-footer">
                              <span className="tracer-actor"><Users size={12} /> {evt.performedByRole === 'system' ? 'System' : evt.performedBy}</span>
                              <span className="tracer-time"><Clock size={12} /> {new Date(evt.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          );
        })()}

        {/* Documents Tab */}
        {tab === 'Documents' && (() => {
          if (tabLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}><div className="spinner" /></div>;
          const docs: any[] = tabData?.Documents || [];
          return (
          <div style={{ marginBottom: 'var(--space-5)' }}>
            <div className="doc-header">
              <h3 className="profile-section-title" style={{ margin: 0 }}><FileText size={16} /> Company Documents</h3>
              <div className="doc-upload-bar">
                <select className="form-input doc-category-select" value={docCategory} onChange={e => setDocCategory(e.target.value)}>
                  {Object.entries(DOC_CATEGORIES).filter(([k]) => k !== 'photo').map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                <button className="btn btn-primary" onClick={() => docFileRef.current?.click()} disabled={uploading}><Upload size={16} /> {uploading ? 'Uploading...' : 'Upload'}</button>
                <input ref={docFileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" style={{ display: 'none' }} onChange={e => { uploadDocs(e.target.files); e.target.value = ''; }} />
              </div>
            </div>
            {docs.length === 0 ? (
              <div className="doc-empty"><FileText size={40} /><p>No documents uploaded yet</p><span>Upload registration, tax, or license documents</span></div>
            ) : (
              <div className="doc-list">
                {docs.map((doc: any) => {
                  const cat = DOC_CATEGORIES[doc.category] || DOC_CATEGORIES.other;
                  const isPdf = doc.mimetype?.includes('pdf');
                  const isImage = doc.mimetype?.startsWith('image/');
                  return (
                    <div key={doc._id} className="doc-card">
                      <div className={`doc-icon ${isPdf ? 'doc-icon-pdf' : isImage ? 'doc-icon-img' : 'doc-icon-file'}`}>
                        <FileText size={20} />
                      </div>
                      <div className="doc-info">
                        <div className="doc-name">{doc.originalName || doc.name}</div>
                        <div className="doc-meta">
                          <span className={`doc-category-badge doc-cat-${cat.color}`}>{cat.label}</span>
                          <span className="doc-meta-sep">·</span>
                          <span>{(doc.size / 1024).toFixed(0)} KB</span>
                          {doc.uploadedAt && <><span className="doc-meta-sep">·</span><span>{new Date(doc.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></>}
                        </div>
                      </div>
                      <div className="doc-actions">
                        <button className="btn btn-ghost doc-action-btn" title="View" onClick={() => adminAPI.viewCompanyDoc(id!, doc._id)}><Eye size={16} /></button>
                        <button className="btn btn-ghost doc-action-btn doc-action-delete" title="Delete" onClick={() => deleteDoc(doc._id)}><Trash2 size={16} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          );
        })()}

        {/* Branches Tab */}
        {tab === 'Branches' && (() => {
          if (tabLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}><div className="spinner" /></div>;
          const branches: any[] = tabData?.Branches || [];
          const filteredBranches = branches.filter((b: any) =>
            !branchSearch || b.name?.toLowerCase().includes(branchSearch.toLowerCase()) ||
            b.address?.city?.toLowerCase().includes(branchSearch.toLowerCase()) ||
            b.address?.country?.toLowerCase().includes(branchSearch.toLowerCase())
          );
          return (
          <div style={{ marginBottom: 'var(--space-5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h3 className="profile-section-title" style={{ margin: 0 }}><GitBranch size={16} /> Branches ({branches.length})</h3>
              {branches.length > 3 && (
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input className="form-input" placeholder="Search branches..." value={branchSearch} onChange={e => setBranchSearch(e.target.value)}
                    style={{ paddingLeft: 32, width: 220, fontSize: 'var(--text-xs)' }} />
                </div>
              )}
            </div>
            {filteredBranches.length === 0 && (
              <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)' }}><GitBranch size={36} style={{ marginBottom: 8 }} /><p>{branchSearch ? 'No matching branches.' : 'No branches added yet.'}</p></div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {filteredBranches.map((b: any) => {
                const isOpen = expandedBranch === b._id;
                const photoCount = b.photos?.length || 0;
                return (
                  <div key={b._id} style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', border: `1px solid ${isOpen ? 'var(--border-hover)' : 'var(--border)'}`, overflow: 'hidden', transition: 'border-color 0.15s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3)', cursor: 'pointer' }} onClick={() => setExpandedBranch(isOpen ? null : b._id)}>
                      <MapPin size={18} style={{ color: b.isPrimary ? 'var(--accent-primary)' : 'var(--text-muted)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 8 }}>{b.name} {b.isPrimary && <span className="badge badge-emerald" style={{ fontSize: 10 }}>HQ</span>}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{[b.address?.street, b.address?.city, b.address?.state, b.address?.country].filter(Boolean).join(', ') || 'No address'}</div>
                        {(b.phone || b.email) && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{[b.phone, b.email].filter(Boolean).join(' · ')}</div>}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0, color: 'var(--text-muted)' }}>
                        {!b.isPrimary && (
                          <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 'var(--text-xs)', gap: 4 }} onClick={e => { e.stopPropagation(); setPrimary(b._id); }}>
                            <Star size={12} /> Set Primary
                          </button>
                        )}
                        {photoCount > 0 && <span style={{ fontSize: 'var(--text-xs)' }}><Image size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />{photoCount}</span>}
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                    {isOpen && (
                      <div style={{ borderTop: '1px solid var(--border)', padding: 'var(--space-3)' }}>
                        {photoCount > 0 ? (
                          <>
                            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 'var(--space-2)' }}>Branch Photos ({photoCount})</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 'var(--space-2)' }}>
                              {b.photos.map((p: any, pi: number) => (
                                <div key={p._id || pi} style={{ aspectRatio: '1', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                                  <img src={p.url ? assetUrl(p.url) : photoUrl('branch-photos', id!, p.filename)} alt={p.originalName || `Photo ${pi + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                              ))}
                            </div>
                          </>
                        ) : (
                          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textAlign: 'center', padding: 'var(--space-2)' }}>No photos for this branch</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          );
        })()}
      </div>

    </>
  );
}
