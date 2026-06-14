import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, X } from 'lucide-react';
import { jobAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function PostJobPage() {
  const nav = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', requiredSkills: [] as string[], minExperience: 0, maxExperience: 5, hiringManager: '', team: '' });
  const [skillInput, setSkillInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  const addSkill = (val: string) => { const s = val.trim(); if (s && !form.requiredSkills.includes(s)) set('requiredSkills', [...form.requiredSkills, s]); setSkillInput(''); };
  const rmSkill = (s: string) => set('requiredSkills', form.requiredSkills.filter(x => x !== s));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) { toast.error('Title and description are required'); return; }
    if (form.requiredSkills.length === 0) { toast.error('Add at least one skill'); return; }
    setSubmitting(true);
    try {
      await jobAPI.create({ title: form.title, description: form.description, requiredSkills: form.requiredSkills, minExperience: form.minExperience, maxExperience: form.maxExperience });
      toast.success('Job posted successfully!');
      nav('/jobs');
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed to post job');
    } finally { setSubmitting(false); }
  };

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Post a Job</h1></div></header>
      <div className="app-content page-enter">
        <div className="card" style={{ maxWidth: 700, margin: '0 auto' }}>
          <form onSubmit={submit}>
            <div className="form-group"><label className="form-label">Job Title *</label><input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Senior React Developer" /></div>
            <div className="form-group"><label className="form-label">Description *</label><textarea className="form-input" rows={5} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the role, responsibilities, and requirements..." /></div>

            {/* Chip input for skills */}
            <div className="form-group">
              <label className="form-label">Required Skills * <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>— type and press Enter</span></label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: form.requiredSkills.length ? 8 : 0 }}>
                {form.requiredSkills.map(s => (
                  <span key={s} className="skill-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px' }}>
                    {s} <X size={12} style={{ cursor: 'pointer', opacity: 0.6 }} onClick={() => rmSkill(s)} />
                  </span>
                ))}
              </div>
              <input className="form-input" placeholder="e.g. React, TypeScript, Node.js" value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput); } if (e.key === ',' && skillInput.trim()) { e.preventDefault(); addSkill(skillInput.replace(',', '')); } }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group"><label className="form-label">Min Experience (yrs)</label><input className="form-input" type="number" min={0} value={form.minExperience} onChange={e => set('minExperience', +e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Max Experience (yrs)</label><input className="form-input" type="number" min={0} value={form.maxExperience} onChange={e => set('maxExperience', +e.target.value)} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group"><label className="form-label">Hiring Manager</label><input className="form-input" placeholder="e.g. Jane Smith" value={form.hiringManager} onChange={e => set('hiringManager', e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Team / Department</label><input className="form-input" placeholder="e.g. Engineering" value={form.team} onChange={e => set('team', e.target.value)} /></div>
            </div>
            <button className="btn btn-primary" disabled={submitting} style={{ width: '100%', marginTop: 'var(--space-4)' }}><Send size={16} /> {submitting ? 'Posting...' : 'Post Job'}</button>
          </form>
        </div>
      </div>
    </>
  );
}
