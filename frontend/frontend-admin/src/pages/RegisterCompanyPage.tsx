import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, CheckCircle, FileText, Image, Mail, MapPin, Upload, X, AlertCircle, Download, Loader2, Globe, Shield } from 'lucide-react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const STEPS = [
  { n: 1, label: 'Basic Info', icon: Building2 },
  { n: 2, label: 'Address & Contact', icon: MapPin },
  { n: 3, label: 'Documents & Photos', icon: Image },
];

const INDUSTRIES = [
  'Technology', 'Fintech', 'E-Commerce', 'Healthcare', 'Education',
  'Manufacturing', 'Consulting', 'Media & Entertainment', 'Real Estate',
  'Logistics & Supply Chain', 'Automotive', 'Energy', 'Telecommunications',
  'Food & Beverage', 'Retail', 'Agriculture', 'Legal', 'Insurance',
  'Travel & Hospitality', 'Non-Profit', 'Other',
];

export default function RegisterCompanyPage() {
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [creating, setCreating] = useState(false);
  const thumbRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  // Form state
  const [form, setForm] = useState({
    companyAlias: '', name: '', industry: '',
    registrationNumber: '', website: '', phone: '', contactEmail: '',
    addressStreet: '', addressCity: '', addressState: '', addressCountry: '', addressZipCode: '',
  });

  // Alias validation
  const [aliasStatus, setAliasStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const aliasTimer = useRef<ReturnType<typeof setTimeout>>();

  // Files
  const [docs, setDocs] = useState<{ file: File; category: string }[]>([]);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string>('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  // Success modal
  const [credentials, setCredentials] = useState<{ companyAlias: string; contactEmail: string; tempPassword: string } | null>(null);

  // Alias check debounced
  const checkAlias = useCallback(async (alias: string) => {
    const val = alias.toLowerCase().trim();
    if (val.length < 2) { setAliasStatus('idle'); return; }
    setAliasStatus('checking');
    try {
      const data = await adminAPI.checkAlias(val);
      setAliasStatus(data.available ? 'available' : 'taken');
    } catch {
      setAliasStatus('idle');
    }
  }, []);

  const onAliasChange = (val: string) => {
    setForm(p => ({ ...p, companyAlias: val }));
    setAliasStatus('idle');
    clearTimeout(aliasTimer.current);
    if (val.trim().length >= 2) {
      aliasTimer.current = setTimeout(() => checkAlias(val), 600);
    }
  };

  // Thumbnail handling
  const onThumbSelect = (file: File | undefined) => {
    if (!file) return;
    setThumbnail(file);
    const url = URL.createObjectURL(file);
    setThumbPreview(url);
  };

  useEffect(() => () => { if (thumbPreview) URL.revokeObjectURL(thumbPreview); }, [thumbPreview]);

  // Photo handling
  const addPhotos = (fileList: FileList | null) => {
    if (!fileList) return;
    const arr = Array.from(fileList);
    setPhotos(p => [...p, ...arr]);
    setPhotoPreviews(p => [...p, ...arr.map(f => URL.createObjectURL(f))]);
  };

  const removePhoto = (i: number) => {
    URL.revokeObjectURL(photoPreviews[i]);
    setPhotos(p => p.filter((_, idx) => idx !== i));
    setPhotoPreviews(p => p.filter((_, idx) => idx !== i));
  };

  useEffect(() => () => { photoPreviews.forEach(u => URL.revokeObjectURL(u)); }, []);

  // Doc handling
  const removeDoc = (i: number) => setDocs(p => p.filter((_, idx) => idx !== i));

  const hasRegistrationDoc = docs.some(d => d.category === 'registration');
  const canSubmit = hasRegistrationDoc && thumbnail;

  const create = async () => {
    if (!canSubmit) {
      if (!thumbnail) toast.error('Company thumbnail is required');
      if (!hasRegistrationDoc) toast.error('At least one registration document is required');
      return;
    }
    setCreating(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('thumbnail', thumbnail);
      photos.forEach(f => fd.append('photos', f));
      docs.forEach(d => fd.append('documents', d.file));
      fd.append('documentCategories', docs.map(d => d.category).join(','));

      const data = await adminAPI.createCompany(fd);
      setCredentials({ companyAlias: data.companyAlias, contactEmail: data.contactEmail, tempPassword: data.tempPassword });
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to create');
    } finally {
      setCreating(false);
    }
  };

  const downloadCredentials = () => {
    if (!credentials) return;
    const text = `Global Connect - Company Credentials
======================================
Company Alias:  ${credentials.companyAlias}
Contact Email:  ${credentials.contactEmail}
Temp Password:  ${credentials.tempPassword}
Portal:         http://localhost:3102
======================================
Please change this password after first login.`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${credentials.companyAlias}-credentials.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  const aliasIndicator = () => {
    if (aliasStatus === 'checking') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}><Loader2 size={12} className="spin" /> Checking...</span>;
    if (aliasStatus === 'available') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={12} /> Available</span>;
    if (aliasStatus === 'taken') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle size={12} /> Already taken</span>;
    return null;
  };

  // Success modal
  if (credentials) {
    return (
      <>
        <header className="app-header"><div className="header-left"><span style={{ fontWeight: 700 }}>Company Registered</span></div></header>
        <div className="app-content page-enter" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 'var(--space-4)' }}>
          <div className="card" style={{ padding: 'var(--space-8) var(--space-6)', maxWidth: 460, width: '100%', textAlign: 'center', overflow: 'hidden' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, var(--success), #34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-4)', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}>
              <CheckCircle size={28} style={{ color: '#fff' }} />
            </div>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 800, marginBottom: 'var(--space-1)' }}>Company Created Successfully!</h2>
            <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)', marginBottom: 'var(--space-5)', lineHeight: 1.5 }}>Share the credentials below with the company.<br />They must change the password after first login.</p>

            <div style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)', textAlign: 'left', marginBottom: 'var(--space-5)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Building2 size={16} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Company Alias</div>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{credentials.companyAlias}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Mail size={16} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Contact Email</div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{credentials.contactEmail}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Shield size={16} style={{ color: 'var(--success)' }} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Temporary Password</div>
                    <div style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 'var(--text-sm)', color: 'var(--accent-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{credentials.tempPassword}</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={downloadCredentials}><Download size={16} /> Download Credentials File</button>
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => nav('/')}>Back to Companies</button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="detail-back" onClick={() => nav('/')}><ArrowLeft size={18} /> Back to Companies</button>
        </div>
      </header>

      <div className="app-content page-enter">
        <div style={{ maxWidth: 780, margin: '0 auto' }}>
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, marginBottom: 'var(--space-1)' }}>Register New Company</h1>
            <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)' }}>Fill in the details below to onboard a new company onto the platform.</p>
          </div>

          {/* Step Indicator */}
          <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 'var(--space-8)' }}>
            {STEPS.map((s, i) => {
              const isComplete = step > s.n;
              const isCurrent = step === s.n;
              const SIcon = s.icon;
              return (
                <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 100, cursor: isComplete ? 'pointer' : 'default' }}
                    onClick={() => { if (isComplete) setStep(s.n); }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%',
                      border: `2px solid ${isComplete ? 'var(--success)' : isCurrent ? 'var(--accent-primary)' : 'var(--border)'}`,
                      background: isComplete ? 'var(--success)' : isCurrent ? 'var(--accent-primary)' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s'
                    }}>
                      {isComplete ? <CheckCircle size={20} style={{ color: '#fff' }} /> : <SIcon size={20} style={{ color: isCurrent ? '#fff' : 'var(--text-muted)' }} />}
                    </div>
                    <div style={{ marginTop: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: isCurrent ? 'var(--accent-primary)' : isComplete ? 'var(--success)' : 'var(--text-muted)' }}>Step {s.n}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: isCurrent ? 'var(--text-primary)' : 'var(--text-muted)', marginTop: 2, fontWeight: isCurrent ? 600 : 400 }}>{s.label}</div>
                    </div>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', paddingTop: 21 }}>
                      <div style={{ height: 2, width: '100%', background: isComplete ? 'var(--success)' : 'var(--border)', borderRadius: 1, transition: 'background 0.3s' }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="card" style={{ padding: 'var(--space-8)' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}><Building2 size={20} /> Basic Information</h2>
              <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-6)' }}>Core details about the company.</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Company Name <span style={{ color: 'var(--error)' }}>*</span></label>
                    <input className="form-input" placeholder="e.g. Global Connect" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} autoFocus />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Company Alias <span style={{ color: 'var(--error)' }}>*</span></span>
                      {aliasIndicator()}
                    </label>
                    <input className="form-input" placeholder="e.g. globalconnect" value={form.companyAlias}
                      onChange={e => onAliasChange(e.target.value)}
                      style={{ borderColor: aliasStatus === 'taken' ? 'var(--error)' : aliasStatus === 'available' ? 'var(--success)' : undefined }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Industry <span style={{ color: 'var(--error)' }}>*</span></label>
                    <select className="form-input" value={form.industry} onChange={e => setForm(p => ({ ...p, industry: e.target.value }))}>
                      <option value="">Select Industry</option>
                      {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Registration Number</label>
                    <input className="form-input" placeholder="e.g. CIN/GST No." value={form.registrationNumber} onChange={e => setForm(p => ({ ...p, registrationNumber: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label"><Globe size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} /> Website <span style={{ color: 'var(--error)' }}>*</span></label>
                  <input className="form-input" placeholder="https://company.com" value={form.website} onChange={e => setForm(p => ({ ...p, website: e.target.value }))} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border)' }}>
                  <button className="btn btn-primary btn-lg" onClick={() => {
                    if (!form.name || !form.companyAlias || !form.industry || !form.website) { toast.error('Fill all required fields'); return; }
                    if (aliasStatus !== 'available') { toast.error('Company alias must be available'); return; }
                    setStep(2);
                  }}>Next: Address & Contact <ArrowRight size={16} /></button>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Address & Contact */}
          {step === 2 && (
            <div className="card" style={{ padding: 'var(--space-8)' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}><MapPin size={20} /> Address & Contact</h2>
              <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-6)' }}>Where the company is located and how to reach them.</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <h3 style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={14} /> Registered Address</h3>
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">Street Address</label><input className="form-input" placeholder="123 Business Blvd" value={form.addressStreet} onChange={e => setForm(p => ({ ...p, addressStreet: e.target.value }))} autoFocus /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">City</label><input className="form-input" placeholder="City" value={form.addressCity} onChange={e => setForm(p => ({ ...p, addressCity: e.target.value }))} /></div>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">State / Province</label><input className="form-input" placeholder="State" value={form.addressState} onChange={e => setForm(p => ({ ...p, addressState: e.target.value }))} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">Country</label><input className="form-input" placeholder="Country" value={form.addressCountry} onChange={e => setForm(p => ({ ...p, addressCountry: e.target.value }))} /></div>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">ZIP / Postal Code</label><input className="form-input" placeholder="ZIP" value={form.addressZipCode} onChange={e => setForm(p => ({ ...p, addressZipCode: e.target.value }))} /></div>
                </div>

                <h3 style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 'var(--space-2)' }}><Mail size={14} /> Contact Information</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">Contact Email</label><input className="form-input" type="email" placeholder="contact@company.com" value={form.contactEmail} onChange={e => setForm(p => ({ ...p, contactEmail: e.target.value }))} /></div>
                  <div className="form-group" style={{ margin: 0 }}><label className="form-label">Phone Number</label><input className="form-input" placeholder="+1 234 567 8900" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border)' }}>
                  <button className="btn btn-secondary btn-lg" onClick={() => setStep(1)}><ArrowLeft size={16} /> Back</button>
                  <button className="btn btn-primary btn-lg" onClick={() => setStep(3)}>Next: Documents & Photos <ArrowRight size={16} /></button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Documents & Photos */}
          {step === 3 && (
            <div className="card" style={{ padding: 'var(--space-8)' }}>
              <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}><Image size={20} /> Documents & Photos</h2>
              <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-6)' }}>Upload company thumbnail, photos, and compliance documents.</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

                {/* Thumbnail */}
                <div>
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    Company Thumbnail <span style={{ color: 'var(--error)' }}>*</span>
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                    {thumbPreview ? (
                      <div style={{ position: 'relative' }}>
                        <img src={thumbPreview} alt="Thumbnail" style={{ width: 80, height: 80, borderRadius: 'var(--radius-lg)', objectFit: 'cover', border: '2px solid var(--border)' }} />
                        <button className="btn btn-ghost" style={{ position: 'absolute', top: -8, right: -8, padding: 2, background: 'var(--surface-1)', borderRadius: '50%', border: '1px solid var(--border)' }} onClick={() => { setThumbnail(null); setThumbPreview(''); }}><X size={12} /></button>
                      </div>
                    ) : (
                      <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-lg)', border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'var(--surface-1)' }}
                        onClick={() => thumbRef.current?.click()}>
                        <Upload size={24} style={{ color: 'var(--text-muted)' }} />
                      </div>
                    )}
                    <div>
                      <button className="btn btn-secondary" onClick={() => thumbRef.current?.click()}>{thumbnail ? 'Change' : 'Upload Thumbnail'}</button>
                      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4 }}>Square image, max 10MB</p>
                    </div>
                    <input ref={thumbRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => onThumbSelect(e.target.files?.[0])} />
                  </div>
                </div>

                {/* Company Photos */}
                <div>
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    Company Photos
                  </h3>
                  {photos.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                      {photoPreviews.map((url, i) => (
                        <div key={i} style={{ position: 'relative', aspectRatio: '1', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                          <img src={url} alt={`Photo ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button className="btn btn-ghost" style={{ position: 'absolute', top: 4, right: 4, padding: 2, background: 'rgba(0,0,0,0.6)', borderRadius: '50%', color: '#fff' }} onClick={() => removePhoto(i)}><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                  <button className="btn btn-secondary" onClick={() => photoRef.current?.click()}><Upload size={14} /> Add Photos</button>
                  <input ref={photoRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={e => { addPhotos(e.target.files); e.target.value = ''; }} />
                </div>

                {/* Documents */}
                <div>
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    Compliance Documents <span style={{ color: 'var(--error)' }}>*</span>
                    {!hasRegistrationDoc && <span style={{ fontSize: 'var(--text-xs)', color: 'orange', fontWeight: 400, marginLeft: 8 }}>Registration document required</span>}
                  </h3>

                  <DocUploadRow onAdd={(file, cat) => setDocs(p => [...p, { file, category: cat }])} />

                  {docs.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                      {docs.map((d, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-1)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                          <FileText size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                          <span style={{ flex: 1, fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.file.name}</span>
                          <span className="badge" style={{ fontSize: 'var(--text-xs)' }}>{d.category}</span>
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{(d.file.size / 1024).toFixed(0)} KB</span>
                          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => removeDoc(i)}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border)' }}>
                  <button className="btn btn-secondary btn-lg" onClick={() => setStep(2)}><ArrowLeft size={16} /> Back</button>
                  <button className="btn btn-primary btn-lg" onClick={create} disabled={creating || !canSubmit}>
                    {creating ? <><Loader2 size={16} className="spin" /> Registering...</> : <><CheckCircle size={16} /> Register Company</>}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function DocUploadRow({ onAdd }: { onAdd: (file: File, category: string) => void }) {
  const [cat, setCat] = useState('registration');
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
      <select className="form-input" style={{ width: 200 }} value={cat} onChange={e => setCat(e.target.value)}>
        <option value="registration">Registration Certificate</option>
        <option value="tax">Tax Document</option>
        <option value="license">Business License</option>
        <option value="identity">ID Proof</option>
        <option value="address_proof">Address Proof</option>
        <option value="other">Other</option>
      </select>
      <button className="btn btn-secondary" onClick={() => ref.current?.click()}><Upload size={14} /> Choose File</button>
      <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" style={{ display: 'none' }}
        onChange={e => { if (e.target.files?.[0]) { onAdd(e.target.files[0], cat); e.target.value = ''; } }} />
    </div>
  );
}
