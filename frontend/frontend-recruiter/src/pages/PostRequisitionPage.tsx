import React, { useState, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, FileText, Briefcase, DollarSign, X, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';

const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'remote'] as const;
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'] as const;

function renderMarkdown(md: string): string {
  let html = md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>');
  html = html.replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');
  html = html.replace(/\n{2,}/g, '</p><p>');
  html = '<p>' + html + '</p>';
  html = html.replace(/<p>\s*<(h[123]|ul|blockquote)/g, '<$1');
  html = html.replace(/<\/(h[123]|ul|blockquote)>\s*<\/p>/g, '</$1>');
  html = html.replace(/<p>\s*<\/p>/g, '');
  return html;
}

export default function PostRequisitionPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', jobType: 'full-time', experienceMin: 0, experienceMax: 10, salaryMin: '', salaryMax: '', salaryCurrency: 'USD', locationCity: '', locationState: '', locationCountry: '' });
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [descTab, setDescTab] = useState<'write'|'preview'>('write');

  const sf = (k: string, v: string | number) => setForm(p => ({ ...p, [k]: v }));

  const addSkill = (raw: string) => {
    const items = raw.split(',').map(s => s.trim().toLowerCase()).filter(s => s && !skills.includes(s));
    if (items.length) setSkills(prev => [...prev, ...items]);
    setSkillInput('');
  };

  const handleSkillKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (skillInput.trim()) addSkill(skillInput);
    }
  };

  const handleSkillChange = (val: string) => {
    if (val.includes(',')) {
      addSkill(val);
    } else {
      setSkillInput(val);
    }
  };

  const removeSkill = (s: string) => setSkills(prev => prev.filter(x => x !== s));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    if (!form.description.trim()) { toast.error('Description is required'); return; }
    setSubmitting(true);
    try {
      await jobAPI.create({
        title: form.title,
        description: form.description,
        requiredSkills: skills,
        experienceMin: form.experienceMin,
        experienceMax: form.experienceMax,
        jobType: form.jobType,
        salaryMin: form.salaryMin ? +form.salaryMin : undefined,
        salaryMax: form.salaryMax ? +form.salaryMax : undefined,
        salaryCurrency: form.salaryCurrency,
        location: [form.locationCity, form.locationState, form.locationCountry].filter(Boolean).join(', '),
      });
      toast.success('Requisition posted!');
      navigate('/');
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">New Requisition</h1>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="form-page-wrap">
          <div className="form-page-header">
            <div className="form-page-icon"><FileText size={24} /></div>
            <div>
              <h2 className="form-page-title">Post a Requisition</h2>
              <p className="form-page-desc">Define the role and requirements for your open position.</p>
            </div>
          </div>

          <form onSubmit={submit}>
            <div className="form-section">
              <div className="form-section-label"><Briefcase size={13} /> Role Details</div>
              <div className="form-page-grid">
                <div className="form-group"><label className="form-label">Title <span className="req">*</span></label><input className="form-input" value={form.title} onChange={e => sf('title', e.target.value)} placeholder="Senior Full-Stack Engineer" autoFocus /></div>
                <div className="form-group"><label className="form-label">Job Type</label>
                  <select className="form-input" value={form.jobType} onChange={e => sf('jobType', e.target.value)}>
                    {JOB_TYPES.map(t => <option key={t} value={t}>{t.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-label"><MapPin size={13} /> Location</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.locationCity} onChange={e => sf('locationCity', e.target.value)} placeholder="San Francisco" /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.locationState} onChange={e => sf('locationState', e.target.value)} placeholder="California" /></div>
                <div className="form-group"><label className="form-label">Country</label><input className="form-input" value={form.locationCountry} onChange={e => sf('locationCountry', e.target.value)} placeholder="USA" /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-label"><FileText size={13} /> Description (Markdown) <span className="req">*</span></div>
              <div className="md-editor-box">
                <div className="md-editor-tabs">
                  <button type="button" className={`md-editor-tab${descTab === 'write' ? ' active' : ''}`} onClick={() => setDescTab('write')}>Write</button>
                  <button type="button" className={`md-editor-tab${descTab === 'preview' ? ' active' : ''}`} onClick={() => setDescTab('preview')}>Preview</button>
                </div>
                {descTab === 'write' ? (
                  <textarea className="md-editor-textarea" value={form.description} onChange={e => sf('description', e.target.value)} placeholder={"## About the Role\n\nDescribe responsibilities, team, and expectations...\n\n## Requirements\n\n- Requirement 1\n- Requirement 2\n\n## Nice to Have\n\n- Bonus skill"} />
                ) : (
                  <div className="md-preview">
                    {form.description ? <div dangerouslySetInnerHTML={{ __html: renderMarkdown(form.description) }} /> : <span className="md-preview-empty">Nothing to preview yet...</span>}
                  </div>
                )}
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-label">Required Skills</div>
              <div className="form-group">
                <div className="skill-chips" style={{ marginBottom: skills.length ? 'var(--space-2)' : 0 }}>
                  {skills.map(s => (
                    <span key={s} className="skill-chip">{s} <button type="button" className="skill-chip-remove" onClick={() => removeSkill(s)}><X size={12} /></button></span>
                  ))}
                </div>
                <input className="form-input" value={skillInput} onChange={e => handleSkillChange(e.target.value)} onKeyDown={handleSkillKeyDown} onBlur={() => { if (skillInput.trim()) addSkill(skillInput); }} placeholder="Type a skill and press Enter or comma to add..." />
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-label">Experience</div>
              <div className="form-page-grid">
                <div className="form-group"><label className="form-label">Min Years</label><input className="form-input" type="number" min={0} value={form.experienceMin} onChange={e => sf('experienceMin', Number(e.target.value))} /></div>
                <div className="form-group"><label className="form-label">Max Years</label><input className="form-input" type="number" min={0} value={form.experienceMax} onChange={e => sf('experienceMax', Number(e.target.value))} /></div>
              </div>
            </div>

            <div className="form-section">
              <div className="form-section-label"><DollarSign size={13} /> Compensation</div>
              <div className="form-page-grid" style={{ gridTemplateColumns: '1fr 1fr 0.6fr' }}>
                <div className="form-group"><label className="form-label">Salary Min</label><input className="form-input" type="number" min={0} placeholder="50000" value={form.salaryMin} onChange={e => sf('salaryMin', e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Salary Max</label><input className="form-input" type="number" min={0} placeholder="120000" value={form.salaryMax} onChange={e => sf('salaryMax', e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Currency</label>
                  <select className="form-input" value={form.salaryCurrency} onChange={e => sf('salaryCurrency', e.target.value)}>
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="form-page-actions">
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting}><Check size={14} /> {submitting ? 'Posting...' : 'Post Requisition'}</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
