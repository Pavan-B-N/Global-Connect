import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send, ChevronDown, ArrowLeft, Building2, Eye, PenLine,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { connectsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

/* Auto-generate connect name: "April 2026" */
const connectName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export default function NewConnectPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [manager, setManager] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  /* form state */
  const [period, setPeriod] = useState('');
  const [reflectFrom, setReflectFrom] = useState('');
  const [reflectTo, setReflectTo] = useState('');
  const [reflectPast, setReflectPast] = useState('');
  const [planFuture, setPlanFuture] = useState('');

  /* tab state: 'write' | 'preview' */
  const [tabPast, setTabPast] = useState('write');
  const [tabFuture, setTabFuture] = useState('write');

  useEffect(() => {
    connectsAPI.managerInfo()
      .then((r: any) => setManager(r.data))
      .catch(() => setManager(null))
      .finally(() => setLoading(false));
  }, []);

  const reflectionPeriod = useMemo(() => {
    if (!reflectFrom && !reflectTo) return '';
    const fmt = (d: string) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    return `${fmt(reflectFrom)} – ${fmt(reflectTo)}`;
  }, [reflectFrom, reflectTo]);

  const submit = async () => {
    if (!reflectPast.trim() && !planFuture.trim()) { toast.error('Please fill in at least one section'); return; }
    setSubmitting(true);
    try {
      await connectsAPI.submit({
        period,
        type: 'performance',
        reflectPast: reflectPast.trim() ? [{ title: 'Reflect on the past', body: reflectPast.trim() }] : [],
        reflectSetbacks: '',
        planFuture: planFuture.trim() ? [{ title: 'Plan for the future', body: planFuture.trim() }] : [],
        planActions: '',
        reflectionPeriod,
        comment: reflectPast.trim(),
      });
      toast.success('Connect submitted!');
      navigate('/connects/under-review');
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  /* reusable tab bar */
  const TabBar = ({ active, onChange }: { active: string; onChange: (t: string) => void }) => (
    <div className="cn-tab-bar">
      <button className={`cn-tab-btn ${active === 'write' ? 'active' : ''}`} onClick={() => onChange('write')}><PenLine size={12} /> Write</button>
      <button className={`cn-tab-btn ${active === 'preview' ? 'active' : ''}`} onClick={() => onChange('preview')}><Eye size={12} /> Preview</button>
    </div>
  );

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  if (!manager) {
    return (
      <>
        <header className="app-header">
          <div className="header-left">
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/connects')}><ArrowLeft size={16} /></button>
            <h1 className="header-title">New Connect</h1>
          </div>
        </header>
        <div className="app-content page-enter">
          <div className="cn-cta-card">
            <div className="cn-cta-icon"><Building2 size={32} /></div>
            <h2 className="cn-cta-title">Join a company first</h2>
            <p className="cn-cta-desc">
              To create a Connect, you need to be part of a company with a reporting manager.
              If you're currently working, ask your company admin to add your profile to their organization.
            </p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/connects')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">New Connect</h1>
        </div>
      </header>

      <div className="app-content page-enter">
        <div className="cn-connect-name">{connectName}</div>

        <div className="cn-meta-row">
          <div className="cn-field">
            <label className="cn-label">Period</label>
            <div className="cn-select-wrap">
              <select className="cn-select" value={period} onChange={e => setPeriod(e.target.value)}>
                <option value="">Select period...</option>
                <option value="Q1 2026">Q1 2026</option>
                <option value="Q2 2026">Q2 2026</option>
                <option value="Q3 2026">Q3 2026</option>
                <option value="Q4 2026">Q4 2026</option>
              </select>
              <ChevronDown size={13} className="cn-select-arrow" />
            </div>
          </div>
          <div className="cn-field">
            <label className="cn-label">Reflection Period</label>
            <div className="cn-date-range">
              <input type="date" className="cn-input cn-date" value={reflectFrom} onChange={e => setReflectFrom(e.target.value)} />
              <span className="cn-date-sep">to</span>
              <input type="date" className="cn-input cn-date" value={reflectTo} onChange={e => setReflectTo(e.target.value)} />
            </div>
          </div>
        </div>

        <h2 className="cn-section-title">Reflect on the past</h2>
        <p className="cn-section-sub">What results did you deliver, and how did you do it?</p>
        <TabBar active={tabPast} onChange={setTabPast} />
        {tabPast === 'write' ? (
          <textarea className="cn-textarea" rows={10} placeholder="Write in markdown..." value={reflectPast} onChange={e => setReflectPast(e.target.value)} />
        ) : (
          <div className="cn-md-preview"><ReactMarkdown>{reflectPast || '*No content yet*'}</ReactMarkdown></div>
        )}

        <h2 className="cn-section-title" style={{ marginTop: 'var(--space-5)' }}>Plan for the future</h2>
        <p className="cn-section-sub">What are your goals for the upcoming period?</p>
        <TabBar active={tabFuture} onChange={setTabFuture} />
        {tabFuture === 'write' ? (
          <textarea className="cn-textarea" rows={10} placeholder="Write in markdown..." value={planFuture} onChange={e => setPlanFuture(e.target.value)} />
        ) : (
          <div className="cn-md-preview"><ReactMarkdown>{planFuture || '*No content yet*'}</ReactMarkdown></div>
        )}

        <div className="cn-submit-row">
          <button className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Send size={14} /> Submit Connect</>}
          </button>
        </div>

      </div>
    </>
  );
}
