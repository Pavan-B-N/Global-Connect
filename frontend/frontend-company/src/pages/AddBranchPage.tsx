import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, X, Check, MapPin, Navigation, Phone, Image } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function AddBranchPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', street: '', city: '', state: '', country: '', zipCode: '', phone: '', email: '' });
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoKey, setPhotoKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const sf = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const addPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setPhotos(prev => [...prev, ...Array.from(files)].slice(0, 10));
    setPhotoKey(k => k + 1);
  };

  const removePhoto = (idx: number) => setPhotos(prev => prev.filter((_, i) => i !== idx));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Branch name is required'); return; }
    setSaving(true);
    try {
      const res: any = await companyAPI.addBranch({
        name: form.name,
        address: { street: form.street, city: form.city, state: form.state, country: form.country, zipCode: form.zipCode },
        phone: form.phone, email: form.email,
      });
      if (photos.length > 0 && res.data) {
        const created = res.data[res.data.length - 1];
        if (created?._id) {
          const fd = new FormData();
          photos.forEach(f => fd.append('photos', f));
          await companyAPI.uploadBranchPhotos(created._id, fd);
        }
      }
      toast.success('Branch added');
      navigate('/profile/branches');
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/profile/branches')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">Add Branch</h1>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="form-page-wrap">
        <div className="form-page-header">
          <div className="form-page-icon"><MapPin size={24} /></div>
          <div><h2 className="form-page-title">Add Branch</h2><p className="form-page-desc">Add a new office or branch location for your company.</p></div>
        </div>
        <form onSubmit={submit}>
              <div className="form-section">
                <div className="form-section-label"><MapPin size={13} /> Branch Details</div>
                <div className="form-group"><label className="form-label">Branch Name <span className="req">*</span></label><input className="form-input" value={form.name} onChange={e => sf('name', e.target.value)} placeholder="e.g., Bangalore HQ" autoFocus /></div>
              </div>

              <div className="form-section">
                <div className="form-section-label"><Navigation size={13} /> Address</div>
                <div className="form-page-grid">
                  <div className="form-group full-width"><label className="form-label">Street</label><input className="form-input" value={form.street} onChange={e => sf('street', e.target.value)} placeholder="e.g., 100 MG Road" /></div>
                  <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.city} onChange={e => sf('city', e.target.value)} placeholder="e.g., Bangalore" /></div>
                  <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.state} onChange={e => sf('state', e.target.value)} placeholder="e.g., Karnataka" /></div>
                  <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={form.country} onChange={e => sf('country', e.target.value)} placeholder="e.g., India" /></div>
                  <div className="form-group"><label className="form-label">Zip Code</label><input className="form-input" value={form.zipCode} onChange={e => sf('zipCode', e.target.value)} placeholder="e.g., 560001" /></div>
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-label"><Phone size={13} /> Contact</div>
                <div className="form-page-grid">
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => sf('phone', e.target.value)} placeholder="+91 …" /></div>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email} onChange={e => sf('email', e.target.value)} placeholder="branch@company.com" /></div>
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-label"><Image size={13} /> Photos <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>({photos.length}/10)</span></div>
                {photos.length > 0 ? (
                  <div className="form-photo-grid">
                    {photos.map((f, i) => (
                      <div key={i} className="form-photo-item">
                        <img src={URL.createObjectURL(f)} alt={f.name} />
                        <button type="button" className="form-photo-remove" onClick={() => removePhoto(i)} title="Remove"><X size={12} /></button>
                      </div>
                    ))}
                    {photos.length < 10 && (
                      <label className="form-photo-add">
                        <Upload size={16} />
                        Add
                        <input key={photoKey} type="file" multiple accept="image/*" onChange={addPhotos} />
                      </label>
                    )}
                  </div>
                ) : (
                  <label className="form-upload-zone">
                    <div className="form-upload-zone-icon"><Upload size={18} /></div>
                    <div>Click to upload branch photos</div>
                    <div className="form-upload-hint">JPG, PNG up to 10 photos</div>
                    <input key={photoKey} type="file" multiple accept="image/*" onChange={addPhotos} />
                  </label>
                )}
              </div>

          <div className="form-page-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/profile/branches')}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}><Check size={14} /> {saving ? 'Saving...' : 'Add Branch'}</button>
          </div>
        </form>
        </div>
      </div>
    </>
  );
}
