import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Users, Edit3 } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function NewTeamPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const [form, setForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(!!id);

  useEffect(() => {
    if (!id) return;
    companyAPI.teams().then((r: any) => {
      const team = (r.data || []).find((t: any) => t._id === id);
      if (team) setForm({ name: team.name, description: team.description || '' });
    }).catch(() => toast.error('Failed to load team')).finally(() => setLoading(false));
  }, [id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Team name is required'); return; }
    setSubmitting(true);
    try {
      if (isEdit) { await companyAPI.updateTeam(id!, form); toast.success('Team updated'); }
      else { await companyAPI.createTeam(form); toast.success('Team created'); }
      navigate('/teams');
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/teams')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{isEdit ? 'Edit Team' : 'New Team'}</h1>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="form-page-wrap">
        <div className="form-page-header">
          <div className="form-page-icon">{isEdit ? <Edit3 size={24} /> : <Users size={24} />}</div>
          <div><h2 className="form-page-title">{isEdit ? 'Edit Team' : 'New Team'}</h2><p className="form-page-desc">{isEdit ? 'Update team details below.' : 'Create a new team for your organization.'}</p></div>
        </div>
        <form onSubmit={submit}>
              <div className="form-section">
                <div className="form-section-label"><Users size={13} /> Team Details</div>
                <div className="form-group"><label className="form-label">Team Name <span className="req">*</span></label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g., Engineering" autoFocus /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" rows={4} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Briefly describe what this team does and its responsibilities..." /></div>
              </div>
          <div className="form-page-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/teams')}>Cancel</button>
            <button className="btn btn-primary" disabled={submitting}><Check size={14} /> {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Team'}</button>
          </div>
        </form>
        </div>
      </div>
    </>
  );
}
