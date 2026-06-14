import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  User, Save, Plus, X, Briefcase, GraduationCap, FolderOpen,
  Star, MapPin, Trash2, Edit3, Pencil, Link,
  ExternalLink, CheckCircle, Building2, Calendar, Camera, ImagePlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { profileAPI } from '../services/api';

const fmtDate = (d: string | Date) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : '';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [headline, setHeadline] = useState(user?.headline || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [locationCity, setLocationCity] = useState('');
  const [locationState, setLocationState] = useState('');
  const [locationCountry, setLocationCountry] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(user?.skills || []);
  const [openToWork, setOpenToWork] = useState(user?.isOpenToWork ?? true);
  const [salaryExpectation, setSalaryExpectation] = useState(user?.salaryExpectation || '');
  const [salaryCurrency, setSalaryCurrency] = useState(user?.salaryCurrency || 'USD');
  const [noticePeriodDays, setNoticePeriodDays] = useState(user?.noticePeriodDays || '');
  const [preferredLocations, setPreferredLocations] = useState<string[]>(user?.preferredLocations || []);
  const [prefLocInput, setPrefLocInput] = useState('');
  const [savingAbout, setSavingAbout] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [editingAbout, setEditingAbout] = useState(false);
  const [editingPrefs, setEditingPrefs] = useState(false);
  const [editingLinks, setEditingLinks] = useState(false);
  const [savingLinks, setSavingLinks] = useState(false);
  const [socialLinks, setSocialLinks] = useState(user?.socialLinks || { leetcode: '', linkedin: '', codeforces: '', codechef: '', github: '' });
  const mounted = useRef(false);

  /* Parse location string into parts */
  useEffect(() => {
    const parts = (user?.location || '').split(',').map((s: string) => s.trim());
    setLocationCity(parts[0] || '');
    setLocationState(parts[1] || '');
    setLocationCountry(parts[2] || '');
  }, [user?.location]);

  /* photo uploads */
  const photoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const getPhotoUrl = () => user?.profilePhotoUrl || null;
  const getCoverUrl = () => user?.coverPhotoUrl || null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Max 5 MB'); return; }
    setUploadingPhoto(true);
    try { await profileAPI.uploadPhoto(file); await refreshProfile(); toast.success('Profile photo updated'); } catch (err: any) { toast.error(err.message || 'Upload failed'); }
    finally { setUploadingPhoto(false); if (photoInputRef.current) photoInputRef.current.value = ''; }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('Max 10 MB'); return; }
    setUploadingCover(true);
    try { await profileAPI.uploadCover(file); await refreshProfile(); toast.success('Cover image updated'); } catch (err: any) { toast.error(err.message || 'Upload failed'); }
    finally { setUploadingCover(false); if (coverInputRef.current) coverInputRef.current.value = ''; }
  };

  const handleDeletePhoto = async () => {
    try { await profileAPI.deletePhoto(); await refreshProfile(); toast.success('Photo removed'); } catch { toast.error('Failed'); }
  };
  const handleDeleteCover = async () => {
    try { await profileAPI.deleteCover(); await refreshProfile(); toast.success('Cover removed'); } catch { toast.error('Failed'); }
  };

  /* modals */
  const [showExpModal, setShowExpModal] = useState(false);
  const [showEduModal, setShowEduModal] = useState(false);
  const [showProjModal, setShowProjModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState({ company: '', title: '', location: '', startDate: '', endDate: '', current: false, description: '' });
  const [eduForm, setEduForm] = useState({ institution: '', degree: '', field: '', startDate: '', endDate: '', grade: '' });
  const [projForm, setProjForm] = useState({ name: '', description: '', url: '', skills: '' });

  /* Section-specific saves */
  const saveAbout = async () => {
    setSavingAbout(true);
    try {
      const location = [locationCity, locationState, locationCountry].filter(Boolean).join(', ');
      await profileAPI.update({ headline, bio, location });
      await refreshProfile();
      toast.success('About updated');
      setEditingAbout(false);
    } catch (err: any) { toast.error(err.message || 'Failed'); }
    finally { setSavingAbout(false); }
  };

  const savePreferences = async () => {
    setSavingPrefs(true);
    try {
      await profileAPI.update({ salaryExpectation: salaryExpectation ? +salaryExpectation : undefined, salaryCurrency, noticePeriodDays: noticePeriodDays ? +noticePeriodDays : undefined, preferredLocations });
      await refreshProfile();
      toast.success('Preferences updated');
      setEditingPrefs(false);
    } catch (err: any) { toast.error(err.message || 'Failed'); }
    finally { setSavingPrefs(false); }
  };

  const saveLinks = async () => {
    setSavingLinks(true);
    try {
      await profileAPI.update({ socialLinks });
      await refreshProfile();
      toast.success('Links updated');
      setEditingLinks(false);
    } catch (err: any) { toast.error(err.message || 'Failed'); }
    finally { setSavingLinks(false); }
  };

  /* Auto-save Open to Work toggle */
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    profileAPI.toggleOpenToWork(openToWork).then(() => refreshProfile()).catch(() => toast.error('Failed to update'));
  }, [openToWork]);

  /* Auto-save skills */
  const skillsSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSkills = useCallback(async (s: string[]) => {
    try { await profileAPI.update({ skills: s }); await refreshProfile(); } catch { toast.error('Failed to save skills'); }
  }, [refreshProfile]);

  const addSkill = (e?: React.KeyboardEvent) => {
    if (e && e.key !== 'Enter') return;
    const s = skillInput.trim().toLowerCase();
    if (s && !skills.includes(s)) {
      const next = [...skills, s];
      setSkills(next);
      if (skillsSaveTimer.current) clearTimeout(skillsSaveTimer.current);
      skillsSaveTimer.current = setTimeout(() => saveSkills(next), 400);
    }
    setSkillInput('');
  };
  const removeSkill = (s: string) => {
    const next = skills.filter(sk => sk !== s);
    setSkills(next);
    if (skillsSaveTimer.current) clearTimeout(skillsSaveTimer.current);
    skillsSaveTimer.current = setTimeout(() => saveSkills(next), 400);
  };

  /* Experience CRUD */
  const openExpModal = (exp?: any) => {
    if (exp) { setEditingId(exp._id); setExpForm({ company: exp.company, title: exp.title, location: exp.location || '', startDate: exp.startDate?.slice(0,10) || '', endDate: exp.endDate?.slice(0,10) || '', current: exp.current || false, description: exp.description || '' }); }
    else { setEditingId(null); setExpForm({ company: '', title: '', location: '', startDate: '', endDate: '', current: false, description: '' }); }
    setShowExpModal(true);
  };
  const saveExp = async () => { try { if (editingId) await profileAPI.updateExperience(editingId, expForm); else await profileAPI.addExperience(expForm); await refreshProfile(); setShowExpModal(false); toast.success('Experience saved'); } catch (e: any) { toast.error(e.message); } };
  const deleteExp = async (id: string) => { try { await profileAPI.deleteExperience(id); await refreshProfile(); toast.success('Deleted'); } catch { toast.error('Failed'); } };

  /* Education CRUD */
  const openEduModal = (edu?: any) => {
    if (edu) { setEditingId(edu._id); setEduForm({ institution: edu.institution, degree: edu.degree, field: edu.field || '', startDate: edu.startDate?.slice(0,10) || '', endDate: edu.endDate?.slice(0,10) || '', grade: edu.grade || '' }); }
    else { setEditingId(null); setEduForm({ institution: '', degree: '', field: '', startDate: '', endDate: '', grade: '' }); }
    setShowEduModal(true);
  };
  const saveEdu = async () => { try { if (editingId) await profileAPI.updateEducation(editingId, eduForm); else await profileAPI.addEducation(eduForm); await refreshProfile(); setShowEduModal(false); toast.success('Education saved'); } catch (e: any) { toast.error(e.message); } };
  const deleteEdu = async (id: string) => { try { await profileAPI.deleteEducation(id); await refreshProfile(); toast.success('Deleted'); } catch { toast.error('Failed'); } };

  /* Projects CRUD */
  const openProjModal = (proj?: any) => {
    if (proj) { setEditingId(proj._id); setProjForm({ name: proj.name, description: proj.description || '', url: proj.url || '', skills: (proj.skills || []).join(', ') }); }
    else { setEditingId(null); setProjForm({ name: '', description: '', url: '', skills: '' }); }
    setShowProjModal(true);
  };
  const saveProj = async () => { try { const d = { ...projForm, skills: projForm.skills.split(',').map(s => s.trim()).filter(Boolean) }; if (editingId) await profileAPI.updateProject(editingId, d); else await profileAPI.addProject(d); await refreshProfile(); setShowProjModal(false); toast.success('Project saved'); } catch (e: any) { toast.error(e.message); } };
  const deleteProj = async (id: string) => { try { await profileAPI.deleteProject(id); await refreshProfile(); toast.success('Deleted'); } catch { toast.error('Failed'); } };

  /* current org from most-recent current experience */
  const currentOrg = user?.experience?.find((e: any) => e.current)?.company || null;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">My Profile</h1></div>
      </header>

      <div className="app-content page-enter">

        {/* ── Hero card ── */}
        <div className="pf-hero">
          <div className="pf-banner" style={getCoverUrl() ? { backgroundImage: `url(${getCoverUrl()})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
            <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleCoverUpload} />
            <div className="pf-banner-actions">
              <button className="pf-photo-btn" title="Change cover" onClick={() => coverInputRef.current?.click()} disabled={uploadingCover}>
                {uploadingCover ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <ImagePlus size={14} />}
              </button>
              {getCoverUrl() && (
                <button className="pf-photo-btn pf-photo-btn-danger" title="Remove cover" onClick={handleDeleteCover}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="pf-hero-body">
            <div className="pf-avatar-wrap">
              {getPhotoUrl() ? (
                <img src={getPhotoUrl()!} alt="Profile" className="pf-avatar-img" />
              ) : (
                <div className="pf-avatar">{user?.name?.charAt(0)}</div>
              )}
              <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhotoUpload} />
              <button className="pf-avatar-edit" title="Change photo" onClick={() => photoInputRef.current?.click()} disabled={uploadingPhoto}>
                {uploadingPhoto ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <Camera size={14} />}
              </button>
              {getPhotoUrl() && (
                <button className="pf-avatar-remove" title="Remove photo" onClick={handleDeletePhoto}><X size={10} /></button>
              )}
            </div>
            <div className="pf-hero-main">
              <div className="pf-hero-info">
                <h2 className="pf-name">{user?.name}</h2>
                <p className="pf-headline">{headline || 'Add a headline'}</p>
                <p className="pf-alias">@{user?.globalAlias}{user?.location ? ` · ${user.location}` : ''}</p>
                <div className="pf-hero-badges">
                  <button className={`pf-otw-toggle ${openToWork ? 'pf-otw-on' : ''}`} onClick={() => setOpenToWork(!openToWork)}>
                    <span className="pf-otw-track"><span className="pf-otw-thumb" /></span>
                    Open to Work
                  </button>
                  {currentOrg && <span className="badge badge-blue"><Building2 size={10} /> {currentOrg}</span>}
                </div>
              </div>
              <div className="pf-hero-stats">
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--accent-secondary)' }}>{user?.trustScore || 0}</div><div className="pf-stat-label">Trust</div></div>
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--info)' }}>{user?.experienceYears || 0}y</div><div className="pf-stat-label">Exp</div></div>
                <div className="pf-stat"><div className="pf-stat-value" style={{ color: 'var(--success)' }}>{skills.length}</div><div className="pf-stat-label">Skills</div></div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Two-column layout ── */}
        <div className="pf-grid">
          {/* LEFT — main content */}
          <div className="pf-main">

            {/* About — always visible, inputs always shown */}
            <div className="pf-block">
              <div className="pf-block-header">
                <h3 className="pf-block-title"><User size={16} /> About</h3>
                {!editingAbout && <button className="btn btn-ghost btn-sm" onClick={() => setEditingAbout(true)}><Pencil size={14} /></button>}
              </div>
              <div className="pf-form-grid">
                <div className="pf-field"><label className="pf-label">Headline</label><input className={`pf-input${!editingAbout ? ' pf-input-readonly' : ''}`} placeholder="Full-Stack Engineer · 5 years" value={headline} onChange={e => setHeadline(e.target.value)} readOnly={!editingAbout} /></div>
                <div className="pf-field">
                  <label className="pf-label">Location</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-2)' }}>
                    <input className={`pf-input${!editingAbout ? ' pf-input-readonly' : ''}`} placeholder="City" value={locationCity} onChange={e => setLocationCity(e.target.value)} readOnly={!editingAbout} />
                    <input className={`pf-input${!editingAbout ? ' pf-input-readonly' : ''}`} placeholder="State" value={locationState} onChange={e => setLocationState(e.target.value)} readOnly={!editingAbout} />
                    <input className={`pf-input${!editingAbout ? ' pf-input-readonly' : ''}`} placeholder="Country" value={locationCountry} onChange={e => setLocationCountry(e.target.value)} readOnly={!editingAbout} />
                  </div>
                </div>
              </div>
              <div className="pf-field">
                <label className="pf-label">Bio</label>
                <textarea className={`pf-input pf-textarea${!editingAbout ? ' pf-input-readonly' : ''}`} rows={3} placeholder="Brief professional summary..." value={bio} onChange={e => setBio(e.target.value)} readOnly={!editingAbout} />
              </div>
              {editingAbout && (
                <div className="pf-block-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => { setHeadline(user?.headline || ''); const lp = (user?.location || '').split(',').map((s: string) => s.trim()); setLocationCity(lp[0] || ''); setLocationState(lp[1] || ''); setLocationCountry(lp[2] || ''); setBio(user?.bio || ''); setEditingAbout(false); }}>Cancel</button>
                  <button className="btn btn-primary btn-sm" onClick={saveAbout} disabled={savingAbout}>
                    {savingAbout ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <><Save size={12} /> Save</>}
                  </button>
                </div>
              )}
            </div>

            {/* Experience — only if has data */}
            {(user?.experience?.length > 0) && (
              <div className="pf-block">
                <div className="pf-block-header">
                  <h3 className="pf-block-title"><Briefcase size={16} /> Experience</h3>
                  <button className="btn btn-ghost btn-sm" onClick={() => openExpModal()}><Plus size={14} /></button>
                </div>
                <div className="pf-timeline">
                  {user.experience.map((exp: any) => (
                    <div key={exp._id} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--accent-primary)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-top">
                          <div>
                            <div className="pf-tl-title">{exp.title}</div>
                            <div className="pf-tl-sub">{exp.company}{exp.location ? ` · ${exp.location}` : ''}</div>
                            <div className="pf-tl-date"><Calendar size={10} /> {fmtDate(exp.startDate)} — {exp.current ? 'Present' : fmtDate(exp.endDate)}</div>
                          </div>
                          <div className="pf-entry-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openExpModal(exp)}><Edit3 size={13} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => deleteExp(exp._id)}><Trash2 size={13} /></button>
                          </div>
                        </div>
                        {exp.description && <p className="pf-tl-desc">{exp.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education — only if has data */}
            {(user?.education?.length > 0) && (
              <div className="pf-block">
                <div className="pf-block-header">
                  <h3 className="pf-block-title"><GraduationCap size={16} /> Education</h3>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEduModal()}><Plus size={14} /></button>
                </div>
                <div className="pf-timeline">
                  {user.education.map((edu: any) => (
                    <div key={edu._id} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--info)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-top">
                          <div>
                            <div className="pf-tl-title">{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</div>
                            <div className="pf-tl-sub">{edu.institution}</div>
                            <div className="pf-tl-date"><Calendar size={10} /> {fmtDate(edu.startDate)} — {edu.endDate ? fmtDate(edu.endDate) : 'Present'}{edu.grade ? ` · ${edu.grade}` : ''}</div>
                          </div>
                          <div className="pf-entry-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openEduModal(edu)}><Edit3 size={13} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => deleteEdu(edu._id)}><Trash2 size={13} /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects — only if has data */}
            {(user?.projects?.length > 0) && (
              <div className="pf-block">
                <div className="pf-block-header">
                  <h3 className="pf-block-title"><FolderOpen size={16} /> Projects</h3>
                  <button className="btn btn-ghost btn-sm" onClick={() => openProjModal()}><Plus size={14} /></button>
                </div>
                <div className="pf-timeline">
                  {user.projects.map((proj: any) => (
                    <div key={proj._id} className="pf-tl-item">
                      <div className="pf-tl-dot" style={{ background: 'var(--accent-secondary)' }} />
                      <div className="pf-tl-content">
                        <div className="pf-tl-top">
                          <div>
                            <div className="pf-tl-title">{proj.name}</div>
                            {proj.description && <p className="pf-tl-desc">{proj.description}</p>}
                            {proj.url && <a href={proj.url} target="_blank" rel="noreferrer" className="pf-project-link"><ExternalLink size={11} /> View</a>}
                            {proj.skills?.length > 0 && <div className="pf-chips" style={{ marginTop: 'var(--space-2)' }}>{proj.skills.map((s: string) => <span key={s} className="skill-chip">{s}</span>)}</div>}
                          </div>
                          <div className="pf-entry-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openProjModal(proj)}><Edit3 size={12} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => deleteProj(proj._id)}><Trash2 size={12} /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add section buttons — for missing sections */}
            {(!user?.experience?.length || !user?.education?.length || !user?.projects?.length) && (
              <div className="pf-add-sections">
                {!user?.experience?.length && (
                  <button className="pf-add-section-btn" onClick={() => openExpModal()}>
                    <Briefcase size={16} /> Add Experience
                  </button>
                )}
                {!user?.education?.length && (
                  <button className="pf-add-section-btn" onClick={() => openEduModal()}>
                    <GraduationCap size={16} /> Add Education
                  </button>
                )}
                {!user?.projects?.length && (
                  <button className="pf-add-section-btn" onClick={() => openProjModal()}>
                    <FolderOpen size={16} /> Add Project
                  </button>
                )}
              </div>
            )}

          </div>

          {/* RIGHT — sidebar */}
          <div className="pf-sidebar">
            <div className="pf-side-block">
              <h3 className="pf-block-title"><Star size={16} /> Skills</h3>
              <div className="pf-chips">
                {skills.map(s => (
                  <span key={s} className="skill-chip pf-chip-remove">
                    {s} <button onClick={() => removeSkill(s)}><X size={11} /></button>
                  </span>
                ))}
              </div>
              <div className="pf-add-row">
                <input className="pf-input" placeholder="Add skill…" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => addSkill(e)} />
                <button className="btn btn-secondary btn-sm" onClick={() => addSkill()}>+</button>
              </div>
            </div>

            <div className="pf-side-block">
              <div className="pf-block-header">
                <h3 className="pf-block-title" style={{ marginBottom: 0 }}><MapPin size={16} /> Preferences</h3>
                {!editingPrefs && <button className="btn btn-ghost btn-sm" onClick={() => setEditingPrefs(true)}><Pencil size={14} /></button>}
              </div>
              <div className="pf-side-row">
                <div className="pf-field"><label className="pf-label">Salary</label><input className={`pf-input${!editingPrefs ? ' pf-input-readonly' : ''}`} type="number" placeholder="80000" value={salaryExpectation} onChange={e => setSalaryExpectation(e.target.value)} readOnly={!editingPrefs} /></div>
                <div className="pf-field"><label className="pf-label">Currency</label>
                  <select className={`pf-input${!editingPrefs ? ' pf-input-readonly' : ''}`} value={salaryCurrency} onChange={e => setSalaryCurrency(e.target.value)} disabled={!editingPrefs}>
                    <option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="INR">INR</option>
                  </select>
                </div>
              </div>
              <div className="pf-field"><label className="pf-label">Notice (days)</label><input className={`pf-input${!editingPrefs ? ' pf-input-readonly' : ''}`} type="number" placeholder="30" value={noticePeriodDays} onChange={e => setNoticePeriodDays(e.target.value)} readOnly={!editingPrefs} /></div>
              <label className="pf-label">Preferred Locations</label>
              <div className="pf-chips">
                {preferredLocations.map(l => (
                  <span key={l} className="skill-chip pf-chip-remove">{l} {editingPrefs && <button onClick={() => setPreferredLocations(preferredLocations.filter(x => x !== l))}><X size={11} /></button>}</span>
                ))}
              </div>
              {editingPrefs && (
                <div className="pf-add-row">
                  <input className="pf-input" placeholder="Add location…" value={prefLocInput} onChange={e => setPrefLocInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { const v = prefLocInput.trim(); if (v && !preferredLocations.includes(v)) setPreferredLocations([...preferredLocations, v]); setPrefLocInput(''); } }} />
                  <button className="btn btn-secondary btn-sm" onClick={() => { const v = prefLocInput.trim(); if (v && !preferredLocations.includes(v)) setPreferredLocations([...preferredLocations, v]); setPrefLocInput(''); }}>+</button>
                </div>
              )}
              {editingPrefs && (
                <div className="pf-block-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => { setSalaryExpectation(user?.salaryExpectation || ''); setSalaryCurrency(user?.salaryCurrency || 'USD'); setNoticePeriodDays(user?.noticePeriodDays || ''); setPreferredLocations(user?.preferredLocations || []); setEditingPrefs(false); }}>Cancel</button>
                  <button className="btn btn-primary btn-sm" onClick={savePreferences} disabled={savingPrefs}>
                    {savingPrefs ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <><Save size={12} /> Save</>}
                  </button>
                </div>
              )}
            </div>

            {/* Social Links */}
            <div className="pf-side-block">
              <div className="pf-block-header">
                <h3 className="pf-block-title" style={{ marginBottom: 0 }}><Link size={16} /> Links</h3>
                {!editingLinks && <button className="btn btn-ghost btn-sm" onClick={() => setEditingLinks(true)}><Pencil size={14} /></button>}
              </div>
              {[{ key: 'linkedin', label: 'LinkedIn', prefix: 'linkedin.com/in/' },
                { key: 'github', label: 'GitHub', prefix: 'github.com/' },
                { key: 'leetcode', label: 'LeetCode', prefix: 'leetcode.com/u/' },
                { key: 'codeforces', label: 'Codeforces', prefix: 'codeforces.com/profile/' },
                { key: 'codechef', label: 'CodeChef', prefix: 'codechef.com/users/' },
              ].map(({ key, label, prefix }) => (
                <div key={key} className="pf-field">
                  <label className="pf-label">{label}</label>
                  <div className="pf-link-row">
                    <span className="pf-link-prefix">{prefix}</span>
                    <input className={`pf-input pf-link-input${!editingLinks ? ' pf-input-readonly' : ''}`} placeholder="username" value={(socialLinks as any)[key] || ''} onChange={e => setSocialLinks({ ...socialLinks, [key]: e.target.value })} readOnly={!editingLinks} />
                    {(socialLinks as any)[key] && <a href={`https://${prefix}${(socialLinks as any)[key]}`} target="_blank" rel="noreferrer" className="pf-link-open"><ExternalLink size={13} /></a>}
                  </div>
                </div>
              ))}
              {editingLinks && (
                <div className="pf-block-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => { setSocialLinks(user?.socialLinks || { leetcode: '', linkedin: '', codeforces: '', codechef: '', github: '' }); setEditingLinks(false); }}>Cancel</button>
                  <button className="btn btn-primary btn-sm" onClick={saveLinks} disabled={savingLinks}>
                    {savingLinks ? <div className="spinner" style={{ width: 12, height: 12 }} /> : <><Save size={12} /> Save</>}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {showExpModal && <Modal title={`${editingId ? 'Edit' : 'Add'} Experience`} onClose={() => setShowExpModal(false)} onSave={saveExp}>
        <div className="pf-field"><label className="pf-label">Job Title *</label><input className="pf-input" value={expForm.title} onChange={e => setExpForm({ ...expForm, title: e.target.value })} /></div>
        <div className="pf-field"><label className="pf-label">Company *</label><input className="pf-input" value={expForm.company} onChange={e => setExpForm({ ...expForm, company: e.target.value })} /></div>
        <div className="pf-field"><label className="pf-label">Location</label><input className="pf-input" placeholder="City, State, Country" value={expForm.location} onChange={e => setExpForm({ ...expForm, location: e.target.value })} /></div>
        <div className="pf-form-grid">
          <div className="pf-field"><label className="pf-label">Start Date *</label><input className="pf-input" type="date" value={expForm.startDate} onChange={e => setExpForm({ ...expForm, startDate: e.target.value })} /></div>
          <div className="pf-field"><label className="pf-label">End Date</label><input className="pf-input" type="date" value={expForm.endDate} onChange={e => setExpForm({ ...expForm, endDate: e.target.value })} disabled={expForm.current} /></div>
        </div>
        <label className="pf-checkbox"><input type="checkbox" checked={expForm.current} onChange={e => setExpForm({ ...expForm, current: e.target.checked, endDate: '' })} /><span>I currently work here</span></label>
        <div className="pf-field"><label className="pf-label">Description</label><textarea className="pf-input pf-textarea" rows={3} value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} /></div>
      </Modal>}

      {showEduModal && <Modal title={`${editingId ? 'Edit' : 'Add'} Education`} onClose={() => setShowEduModal(false)} onSave={saveEdu}>
        <div className="pf-field"><label className="pf-label">Institution *</label><input className="pf-input" value={eduForm.institution} onChange={e => setEduForm({ ...eduForm, institution: e.target.value })} /></div>
        <div className="pf-form-grid">
          <div className="pf-field"><label className="pf-label">Degree *</label><input className="pf-input" placeholder="B.S." value={eduForm.degree} onChange={e => setEduForm({ ...eduForm, degree: e.target.value })} /></div>
          <div className="pf-field"><label className="pf-label">Field</label><input className="pf-input" placeholder="Computer Science" value={eduForm.field} onChange={e => setEduForm({ ...eduForm, field: e.target.value })} /></div>
        </div>
        <div className="pf-form-grid">
          <div className="pf-field"><label className="pf-label">Start Date *</label><input className="pf-input" type="date" value={eduForm.startDate} onChange={e => setEduForm({ ...eduForm, startDate: e.target.value })} /></div>
          <div className="pf-field"><label className="pf-label">End Date</label><input className="pf-input" type="date" value={eduForm.endDate} onChange={e => setEduForm({ ...eduForm, endDate: e.target.value })} /></div>
        </div>
        <div className="pf-field"><label className="pf-label">Grade / GPA</label><input className="pf-input" placeholder="3.8 / 4.0" value={eduForm.grade} onChange={e => setEduForm({ ...eduForm, grade: e.target.value })} /></div>
      </Modal>}

      {showProjModal && <Modal title={`${editingId ? 'Edit' : 'Add'} Project`} onClose={() => setShowProjModal(false)} onSave={saveProj}>
        <div className="pf-field"><label className="pf-label">Name *</label><input className="pf-input" value={projForm.name} onChange={e => setProjForm({ ...projForm, name: e.target.value })} /></div>
        <div className="pf-field"><label className="pf-label">Description</label><textarea className="pf-input pf-textarea" rows={3} value={projForm.description} onChange={e => setProjForm({ ...projForm, description: e.target.value })} /></div>
        <div className="pf-field"><label className="pf-label">URL</label><input className="pf-input" type="url" placeholder="https://github.com/..." value={projForm.url} onChange={e => setProjForm({ ...projForm, url: e.target.value })} /></div>
        <div className="pf-field"><label className="pf-label">Technologies</label><input className="pf-input" placeholder="react, typescript, node.js" value={projForm.skills} onChange={e => setProjForm({ ...projForm, skills: e.target.value })} /></div>
      </Modal>}
    </>
  );
}

/* ── Reusable modal ── */
function Modal({ title, onClose, onSave, children }: { title: string; onClose: () => void; onSave: () => void; children: React.ReactNode }) {
  return (
    <div className="pf-modal-overlay" onClick={onClose}>
      <div className="pf-modal" onClick={e => e.stopPropagation()}>
        <div className="pf-modal-header">
          <h3>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="pf-modal-body">{children}</div>
        <div className="pf-modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onSave}>Save</button>
        </div>
      </div>
    </div>
  );
}
