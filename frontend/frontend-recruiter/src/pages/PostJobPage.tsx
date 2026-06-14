import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobAPI } from '../services/api';

export default function PostJobPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('');
  const [expMin, setExpMin] = useState(0);
  const [expMax, setExpMax] = useState(10);
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('full-time');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryCurrency, setSalaryCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data: Record<string, unknown> = {
        title, description,
        requiredSkills: skills.split(',').map(s => s.trim()).filter(Boolean),
        minExperience: expMin, maxExperience: expMax,
        location: location || undefined,
        jobType,
        salaryMin: salaryMin ? +salaryMin : undefined,
        salaryMax: salaryMax ? +salaryMax : undefined,
        salaryCurrency,
      };
      await jobAPI.create(data);
      toast.success('Job posted successfully!');
      navigate('/jobs');
    } catch (err: any) { toast.error(err.message); } finally { setLoading(false); }
  };

  return (
    <>
      <header className="app-header"><div className="header-left"><h1 className="header-title">Post New Job</h1></div></header>
      <div className="app-content page-enter">
        <div className="card" style={{ maxWidth: 700 }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--space-5)' }}><PlusCircle size={18} /> Job Details</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label className="form-label">Job Title</label><input className="form-input" placeholder="Senior Full-Stack Engineer" value={title} onChange={e => setTitle(e.target.value)} required /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" placeholder="Describe the role, responsibilities, and team..." value={description} onChange={e => setDescription(e.target.value)} required rows={5} /></div>
            <div className="form-group"><label className="form-label">Required Skills (comma separated)</label><input className="form-input" placeholder="typescript, react, node.js" value={skills} onChange={e => setSkills(e.target.value)} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group"><label className="form-label">Min Experience (years)</label><input className="form-input" type="number" min={0} value={expMin} onChange={e => setExpMin(Number(e.target.value))} /></div>
              <div className="form-group"><label className="form-label">Max Experience (years)</label><input className="form-input" type="number" min={0} value={expMax} onChange={e => setExpMax(Number(e.target.value))} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group"><label className="form-label">Location</label><input className="form-input" placeholder="e.g., San Francisco, Remote" value={location} onChange={e => setLocation(e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Job Type</label>
                <select className="form-input" value={jobType} onChange={e => setJobType(e.target.value)}>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group"><label className="form-label">Salary Min</label><input className="form-input" type="number" min={0} placeholder="50000" value={salaryMin} onChange={e => setSalaryMin(e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Salary Max</label><input className="form-input" type="number" min={0} placeholder="120000" value={salaryMax} onChange={e => setSalaryMax(e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Currency</label>
                <select className="form-input" value={salaryCurrency} onChange={e => setSalaryCurrency(e.target.value)}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
              {loading ? <div className="spinner" style={{ width: 20, height: 20 }} /> : <><Send size={16} /> Publish Job</>}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
