import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Building2, MapPin, FileText, Plus, Phone, Mail, Globe, ExternalLink, Edit3, Check, Trash2, Upload, ChevronDown, ChevronUp } from 'lucide-react';
import { companyAPI, photoUrl } from '../services/api';
import toast from 'react-hot-toast';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'docs', label: 'Documents' },
  { key: 'branches', label: 'Branches' },
] as const;
type TabKey = typeof TABS[number]['key'];

export default function ProfilePage() {
  const { tab: urlTab } = useParams<{ tab?: string }>();
  const navigate = useNavigate();
  const tab: TabKey = (TABS.find(t => t.key === urlTab)?.key) || 'overview';

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [expandedBranch, setExpandedBranch] = useState<string | null>(null);
  const [editingBranch, setEditingBranch] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [editSaving, setEditSaving] = useState(false);
  const [branchUploading, setBranchUploading] = useState(false);

  useEffect(() => { load(); }, []);
  useEffect(() => { if (!urlTab) navigate('/profile/overview', { replace: true }); }, [urlTab, navigate]);

  const load = () => {
    companyAPI.profile()
      .then((r: any) => setProfile(r.data))
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  };

  const switchTab = (key: TabKey) => navigate(`/profile/${key}`, { replace: true });

  const ef = (k: string, v: any) => setEditForm((p: any) => ({ ...p, [k]: v }));

  const toggleBranch = (id: string) => {
    if (expandedBranch === id) { setExpandedBranch(null); setEditingBranch(null); }
    else { setExpandedBranch(id); setEditingBranch(null); }
  };

  const startEditBranch = (b: any) => {
    setEditForm({ name: b.name, street: b.address?.street || '', city: b.address?.city || '', state: b.address?.state || '', country: b.address?.country || '', zipCode: b.address?.zipCode || '', phone: b.phone || '', email: b.email || '' });
    setEditingBranch(b._id);
  };

  const saveEditBranch = async (branchId: string) => {
    if (!editForm.name?.trim()) { toast.error('Branch name is required'); return; }
    setEditSaving(true);
    try {
      await companyAPI.updateBranch(branchId, {
        name: editForm.name, phone: editForm.phone, email: editForm.email,
        address: { street: editForm.street, city: editForm.city, state: editForm.state, country: editForm.country, zipCode: editForm.zipCode },
      });
      toast.success('Branch updated');
      setEditingBranch(null);
      load();
    } catch (err: any) { toast.error(err.message); }
    finally { setEditSaving(false); }
  };

  const handleBranchPhotoUpload = async (branchId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBranchUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach(f => fd.append('photos', f));
      await companyAPI.uploadBranchPhotos(branchId, fd);
      toast.success('Photos uploaded');
      load();
    } catch (err: any) { toast.error(err.message || 'Upload failed'); }
    finally { setBranchUploading(false); e.target.value = ''; }
  };

  const removeBranchPhoto = async (branchId: string, photoId: string) => {
    if (!confirm('Remove this photo?')) return;
    try { await companyAPI.deleteBranchPhoto(branchId, photoId); toast.success('Photo removed'); load(); }
    catch (err: any) { toast.error(err.message); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}><div className="spinner" /></div>;
  const c = profile;
  if (!c) return <div className="app-content"><p>No company data available</p></div>;

  const websiteHref = c.website?.startsWith('http') ? c.website : `https://${c.website}`;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Company Profile</h1></div>
        <div className="header-right">
          <span className={`badge ${c.verificationStatus === 'verified' ? 'badge-green' : c.verificationStatus === 'rejected' ? 'badge-red' : 'badge-orange'}`}>
            {c.verificationStatus?.replace(/_/g, ' ')}
          </span>
        </div>
      </header>

      <div className="app-content page-enter">
        <div className="cp-tabs">
          {TABS.map(t => <button key={t.key} className={`cp-tab${tab === t.key ? ' active' : ''}`} onClick={() => switchTab(t.key)}>{t.label}</button>)}
        </div>

        {tab === 'overview' && (
          <>
            {c.thumbnail && (
              <div className="cp-hero">
                <img src={photoUrl('thumbnails', c._id, c.thumbnail.filename)} alt="" className="cp-hero-thumb" />
                <div>
                  <h2 className="cp-hero-name">{c.name}</h2>
                  <span className="cp-hero-industry">{c.industry}</span>
                </div>
              </div>
            )}
            <div className="card" style={{ marginTop: 'var(--space-4)' }}>
              <div className="card-header"><span className="card-title"><Building2 size={18} style={{ marginRight: 8 }} />Company Details</span></div>
              <div className="cp-details-grid">
                <DI label="Name" value={c.name} />
                <DI label="Industry" value={c.industry} />
                {c.website && (
                  <div className="cp-detail">
                    <span className="cp-detail-label">Website</span>
                    <a href={websiteHref} target="_blank" rel="noreferrer" className="cp-website-link"><Globe size={13} /> {c.website} <ExternalLink size={11} /></a>
                  </div>
                )}
                <DI label="Phone" value={c.phone} icon={<Phone size={13} />} />
                <DI label="Email" value={c.contactEmail} icon={<Mail size={13} />} />
              </div>
              {c.description && (
                <div style={{ marginTop: 'var(--space-4)', borderTop: '1px solid var(--border)', paddingTop: 'var(--space-3)' }}>
                  <span className="cp-detail-label">Description</span>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginTop: 4 }}>{c.description}</p>
                </div>
              )}
              {c.address && (
                <div style={{ marginTop: 'var(--space-3)' }}>
                  <span className="cp-detail-label"><MapPin size={12} style={{ verticalAlign: 'middle' }} /> Address</span>
                  <p style={{ fontWeight: 500, marginTop: 4 }}>{[c.address.street, c.address.city, c.address.state, c.address.country, c.address.zipCode].filter(Boolean).join(', ')}</p>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'docs' && (
          <div className="card">
            <div className="card-header"><span className="card-title"><FileText size={18} style={{ marginRight: 8 }} />Submitted Documents</span></div>
            {c.documents && c.documents.length > 0 ? (
              <table className="data-table">
                <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th></tr></thead>
                <tbody>
                  {c.documents.map((d: any, i: number) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{d.originalName}</td>
                      <td><span className="badge badge-blue">{d.category}</span></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>{new Date(d.uploadedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state"><div className="empty-state-icon"><FileText size={28} /></div><div className="empty-state-title">No documents</div><p style={{ color: 'var(--text-muted)' }}>Documents submitted during registration appear here</p></div>
            )}
          </div>
        )}

        {tab === 'branches' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>{c.branches?.length || 0} branch{(c.branches?.length || 0) !== 1 ? 'es' : ''}</span>
              <Link to="/profile/branches/new" className="btn btn-primary btn-sm"><Plus size={14} /> Add Branch</Link>
            </div>

            {c.branches && c.branches.length > 0 ? (
              <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                {c.branches.map((b: any) => {
                  const isOpen = expandedBranch === b._id;
                  const isEditing = editingBranch === b._id;
                  const addr = [b.address?.street, b.address?.city, b.address?.state, b.address?.country, b.address?.zipCode].filter(Boolean).join(', ');
                  return (
                    <div key={b._id} className={`card br-card${isOpen ? ' br-card-open' : ''}`}>
                      <div className="br-header" onClick={() => toggleBranch(b._id)}>
                        <div className="br-header-left">
                          <div className="br-icon"><MapPin size={16} /></div>
                          <div><div className="br-name">{b.name}</div><div className="br-addr">{addr || 'No address'}</div></div>
                        </div>
                        <div className="br-header-right">
                          <span className="br-photo-count">{b.photos?.length || 0} photo{(b.photos?.length || 0) !== 1 ? 's' : ''}</span>
                          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="br-body">
                          <div className="br-section">
                            <div className="br-section-header">
                              <span className="br-section-title">Details</span>
                              {!isEditing && <button className="btn btn-ghost btn-sm" onClick={() => startEditBranch(b)}><Edit3 size={13} /> Edit</button>}
                            </div>
                            {isEditing ? (
                              <div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                                  <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label">Branch Name *</label><input className="form-input" value={editForm.name} onChange={e => ef('name', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">Street</label><input className="form-input" value={editForm.street} onChange={e => ef('street', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">City</label><input className="form-input" value={editForm.city} onChange={e => ef('city', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">State</label><input className="form-input" value={editForm.state} onChange={e => ef('state', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={editForm.country} onChange={e => ef('country', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">Zip Code</label><input className="form-input" value={editForm.zipCode} onChange={e => ef('zipCode', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone} onChange={e => ef('phone', e.target.value)} /></div>
                                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email} onChange={e => ef('email', e.target.value)} /></div>
                                </div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 'var(--space-3)' }}>
                                  <button className="btn btn-primary btn-sm" onClick={() => saveEditBranch(b._id)} disabled={editSaving}><Check size={13} /> {editSaving ? 'Saving...' : 'Save'}</button>
                                  <button className="btn btn-ghost btn-sm" onClick={() => setEditingBranch(null)}>Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <div className="br-detail-grid">
                                {b.address?.street && <BDI label="Street" value={b.address.street} />}
                                {b.address?.city && <BDI label="City" value={b.address.city} />}
                                {b.address?.state && <BDI label="State" value={b.address.state} />}
                                {b.address?.country && <BDI label="Country" value={b.address.country} />}
                                {b.address?.zipCode && <BDI label="Zip Code" value={b.address.zipCode} />}
                                {b.phone && <BDI label="Phone" value={b.phone} />}
                                {b.email && <BDI label="Email" value={b.email} />}
                              </div>
                            )}
                          </div>
                          <div className="br-section">
                            <div className="br-section-header">
                              <span className="br-section-title">Photos ({b.photos?.length || 0}/10)</span>
                              {(b.photos?.length || 0) < 10 && (
                                <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                                  <Upload size={13} /> {branchUploading ? 'Uploading...' : 'Add Photos'}
                                  <input type="file" multiple accept="image/*" onChange={e => handleBranchPhotoUpload(b._id, e)} style={{ display: 'none' }} disabled={branchUploading} />
                                </label>
                              )}
                            </div>
                            {b.photos && b.photos.length > 0 ? (
                              <div className="br-photo-grid">
                                {b.photos.map((p: any) => (
                                  <div key={p._id} className="br-photo-item">
                                    <img src={photoUrl('branch-photos', c._id, p.filename)} alt={p.originalName} />
                                    <button className="br-photo-remove" onClick={() => removeBranchPhoto(b._id, p._id)} title="Remove photo"><Trash2 size={12} /></button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>No photos yet</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state"><div className="empty-state-icon"><MapPin size={28} /></div><div className="empty-state-title">No branches yet</div><p style={{ color: 'var(--text-muted)' }}>Add your first office location</p></div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function DI({ label, value, icon }: { label: string; value?: string; icon?: React.ReactNode }) {
  if (!value) return null;
  return (
    <div className="cp-detail">
      <span className="cp-detail-label">{label}</span>
      <p className="cp-detail-value">{icon && <span style={{ marginRight: 4, verticalAlign: 'middle', opacity: 0.6 }}>{icon}</span>}{value}</p>
    </div>
  );
}

function BDI({ label, value }: { label: string; value: string }) {
  return (
    <div className="cp-detail">
      <span className="cp-detail-label">{label}</span>
      <p className="cp-detail-value">{value}</p>
    </div>
  );
}