import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, User, Briefcase, FileText, Mail, Key, Copy, CheckCircle, XCircle, Upload, Trash2, ExternalLink, Shield, Clock } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RecruiterRequestReviewPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [req, setReq] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [creds, setCreds] = useState<{ recruiterAlias: string; tempPassword: string; email: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = () => {
    if (!id) return;
    setLoading(true);
    adminAPI.recruiterRequestDetail(id)
      .then(d => setReq(d))
      .catch(() => toast.error('Failed to load request'))
      .finally(() => setLoading(false));
  };

  const approve = async () => {
    if (!email.trim()) { toast.error('Email is required for the recruiter account'); return; }
    setApproving(true);
    try {
      const result = await adminAPI.approveRequest(req._id, { email: email.trim() });
      setCreds({ recruiterAlias: result.recruiterAlias, tempPassword: result.tempPassword, email: email.trim() });
      toast.success('Recruiter account created!');
      load();
    } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Approval failed'); }
    finally { setApproving(false); }
  };

  const reject = async () => {
    setRejecting(true);
    try {
      await adminAPI.rejectRequest(req._id, rejectNotes);
      toast.success('Request rejected');
      load();
      setShowReject(false);
    } catch { toast.error('Rejection failed'); }
    finally { setRejecting(false); }
  };

  const uploadDocs = async (files: FileList) => {
    if (!files.length) return;
    setUploading(true);
    const fd = new FormData();
    for (let i = 0; i < files.length; i++) fd.append('documents', files[i]);
    try {
      await adminAPI.uploadRequestDocs(req._id, fd);
      toast.success('Documents uploaded');
      load();
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const copyText = (text: string) => { navigator.clipboard.writeText(text); toast.success('Copied'); };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!req) return <div className="app-content"><p>Request not found.</p></div>;

  const isPending = req.status === 'pending';

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost" onClick={() => nav('/recruiter-requests')} style={{ marginRight: 8 }}><ArrowLeft size={18} /></button>
          <div>
            <h1 className="header-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={20} /> Request Review
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: 0 }}>ID: {req._id}</p>
          </div>
        </div>
        <span className={`badge ${req.status === 'pending' ? 'badge-amber' : req.status === 'approved' ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: 'var(--text-sm)', padding: '6px 16px' }}>{req.status?.toUpperCase()}</span>
      </header>

      <div className="app-content page-enter" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 'var(--space-5)', alignItems: 'start' }}>
        {/* Left: Request Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Company Info Card */}
          <div className="card" style={{ borderLeft: '4px solid var(--accent-primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-md)', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Building2 size={28} style={{ color: 'var(--accent-primary)' }} />
              </div>
              <div>
                <h2 style={{ fontWeight: 700, fontSize: 'var(--text-xl)', margin: 0 }}>{req.companyName}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', margin: 0 }}>@{req.companyAlias} · {req.companyIndustry}</p>
              </div>
            </div>
          </div>

          {/* Recruiter Profile Card */}
          <div className="card">
            <h3 style={{ fontWeight: 600, fontSize: 'var(--text-base)', marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}><User size={18} /> Requested Recruiter</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              {[
                { icon: <User size={14} />, label: 'Full Name', value: req.requestedName },
                { icon: <Briefcase size={14} />, label: 'Role', value: req.requestedRole },
                { icon: <Building2 size={14} />, label: 'Department', value: req.department },
                { icon: <Clock size={14} />, label: 'Requested', value: req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A' },
              ].map(({ icon, label, value }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ color: 'var(--text-muted)', marginTop: 2 }}>{icon}</span>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
            {req.justification && (
              <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>Justification</div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{req.justification}</p>
              </div>
            )}
          </div>

          {/* Documents Section */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h3 style={{ fontWeight: 600, fontSize: 'var(--text-base)', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}><FileText size={18} /> Documents ({req.documents?.length || 0})</h3>
              {isPending && (
                <button className="btn btn-secondary" style={{ fontSize: 'var(--text-xs)' }} onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload'}
                </button>
              )}
              <input ref={fileRef} type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" style={{ display: 'none' }} onChange={e => e.target.files && uploadDocs(e.target.files)} />
            </div>
            {(!req.documents || req.documents.length === 0) ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--text-muted)' }}>
                <FileText size={32} style={{ margin: '0 auto var(--space-2)' }} />
                <p style={{ fontSize: 'var(--text-sm)' }}>No documents attached</p>
                {isPending && <p style={{ fontSize: 'var(--text-xs)' }}>Upload relevant documents for record-keeping</p>}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {req.documents.map((doc: any) => (
                  <div key={doc._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <FileText size={16} style={{ color: 'var(--accent-primary)' }} />
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 'var(--text-sm)' }}>{doc.originalName || doc.name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : ''}{doc.size ? ` · ${(doc.size / 1024).toFixed(0)} KB` : ''}</div>
                      </div>
                    </div>
                    <a href={adminAPI.downloadRequestDoc(req._id, doc._id)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ padding: 6 }}><ExternalLink size={14} /></a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Action Panel */}
        <div style={{ position: 'sticky', top: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {isPending && !creds && (
            <div className="card" style={{ border: '2px solid var(--accent-primary)' }}>
              <h3 style={{ fontWeight: 700, fontSize: 'var(--text-base)', marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 8 }}><Key size={18} /> Action Required</h3>

              <div style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Mail size={14} /> Recruiter Email <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input className="form-input" type="email" placeholder="recruiter@company.com" value={email} onChange={e => setEmail(e.target.value)} />
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>A unique alias and password will be auto-generated.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <button className="btn btn-success" style={{ width: '100%', justifyContent: 'center' }} onClick={approve} disabled={approving}>
                  {approving ? 'Generating Account...' : <><CheckCircle size={16} /> Approve & Generate Account</>}
                </button>
                <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowReject(true)}>
                  <XCircle size={16} /> Reject Request
                </button>
              </div>

              {showReject && (
                <div style={{ marginTop: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)' }}>
                  <label className="form-label">Rejection Reason</label>
                  <textarea className="form-input" rows={3} placeholder="Provide a reason for rejection..." value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} style={{ resize: 'vertical' }} />
                  <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                    <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowReject(false)}>Cancel</button>
                    <button className="btn btn-danger" style={{ flex: 1 }} onClick={reject} disabled={rejecting}>{rejecting ? 'Rejecting...' : 'Confirm Reject'}</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Generated Credentials */}
          {creds && (
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(14,165,233,0.06))', border: '2px solid rgba(16,185,129,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-4)' }}>
                <CheckCircle size={22} style={{ color: 'var(--success)' }} />
                <h3 style={{ fontWeight: 700, color: 'var(--success)', margin: 0 }}>Account Created</h3>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>Share these credentials with the company. The recruiter should change their password on first login.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {[
                  { label: 'Recruiter Alias', value: creds.recruiterAlias },
                  { label: 'Temporary Password', value: creds.tempPassword },
                  { label: 'Email', value: creds.email },
                ].map(({ label, value }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', padding: '10px 12px', border: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: 'var(--text-sm)' }}>{value}</div>
                    </div>
                    <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => copyText(value)}><Copy size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Status info for resolved requests */}
          {!isPending && !creds && (
            <div className="card">
              <h3 style={{ fontWeight: 600, fontSize: 'var(--text-base)', marginBottom: 'var(--space-3)' }}>Resolution</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-2)' }}>
                {req.status === 'approved' ? <CheckCircle size={18} style={{ color: 'var(--success)' }} /> : <XCircle size={18} style={{ color: 'var(--danger)' }} />}
                <span style={{ fontWeight: 700, color: req.status === 'approved' ? 'var(--success)' : 'var(--danger)' }}>{req.status?.toUpperCase()}</span>
              </div>
              {req.adminNotes && (
                <div style={{ padding: 'var(--space-3)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', marginTop: 'var(--space-2)' }}>
                  <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>Admin Notes</div>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: 0 }}>{req.adminNotes}</p>
                </div>
              )}
              {req.generatedAlias && (
                <div style={{ marginTop: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>Generated Alias</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>@{req.generatedAlias}</div>
                </div>
              )}
              {req.updatedAt && (
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-3)' }}>Resolved on {new Date(req.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
