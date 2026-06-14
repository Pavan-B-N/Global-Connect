import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, UserPlus, Edit3, User, Briefcase, Search } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

const ROLES = ['Employee', 'Manager', 'Project Manager', 'Hiring Manager', 'Team Lead', 'Director', 'VP', 'CXO', 'Intern'] as const;

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;

  const [teams, setTeams] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [allEmployees, setAllEmployees] = useState<any[]>([]);
  const [form, setForm] = useState({ employeeId: '', name: '', email: '', companyEmail: '', phone: '', role: '', department: '', teamId: '', branchId: '', candidateId: '', candidateAlias: '', reportsTo: '' });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  /* candidate search state */
  const [candidateQuery, setCandidateQuery] = useState('');
  const [candidateResults, setCandidateResults] = useState<any[]>([]);
  const [candidateSearching, setCandidateSearching] = useState(false);
  const [showCandidateResults, setShowCandidateResults] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const debounceRef = useRef<any>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [tRes, pRes, empRes] = await Promise.all([companyAPI.teams(), companyAPI.profile(), companyAPI.employees()]);
        setTeams((tRes as any).data || []);
        setBranches((pRes as any).data?.branches || []);
        setAllEmployees((empRes as any).data || []);
        if (isEdit) {
          const eRes: any = await companyAPI.employees();
          const emp = (eRes.data || []).find((e: any) => e._id === id);
          if (emp) {
            setForm({ employeeId: emp.employeeId || '', name: emp.name, email: emp.email, companyEmail: emp.companyEmail || '', phone: emp.phone || '', role: emp.role || '', department: emp.department || '', teamId: emp.teamId || '', branchId: emp.branchId || '', candidateId: emp.candidateId || '', candidateAlias: emp.candidateAlias || '', reportsTo: emp.reportsTo || '' });
            if (emp.candidateId) setSelectedCandidate({ _id: emp.candidateId, globalAlias: emp.candidateAlias, name: emp.name, email: emp.email });
          }
        }
      } catch { toast.error('Failed to load data'); }
      finally { setLoading(false); }
    };
    init();
  }, [id, isEdit]);

  const sf = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const searchCandidates = (q: string) => {
    setCandidateQuery(q);
    if (!isEdit) { setSelectedCandidate(null); setForm(p => ({ ...p, candidateId: '', candidateAlias: '', name: '', email: '' })); }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) { setCandidateResults([]); setShowCandidateResults(false); return; }
    debounceRef.current = setTimeout(async () => {
      setCandidateSearching(true);
      try {
        const res: any = await companyAPI.searchCandidates(q);
        setCandidateResults(res.data || []);
        setShowCandidateResults(true);
      } catch { setCandidateResults([]); }
      finally { setCandidateSearching(false); }
    }, 300);
  };

  const pickCandidate = (c: any) => {
    setSelectedCandidate(c);
    setCandidateQuery(c.name);
    setShowCandidateResults(false);
    setForm(p => ({ ...p, candidateId: c._id, candidateAlias: c.globalAlias, name: c.name, email: c.email, phone: c.phone || '' }));
  };

  const clearCandidate = () => {
    setSelectedCandidate(null);
    setCandidateQuery('');
    setCandidateResults([]);
    setForm(p => ({ ...p, candidateId: '', candidateAlias: '', name: '', email: '', phone: '' }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEdit && !form.candidateId) { toast.error('Please select a candidate account'); return; }
    if (!form.name.trim() || !form.email.trim()) { toast.error('Name and email are required'); return; }
    setSubmitting(true);
    try {
      const team = teams.find(t => t._id === form.teamId);
      const branch = branches.find((b: any) => b._id === form.branchId);
      const manager = allEmployees.find((e: any) => e._id === form.reportsTo);
      const payload = { ...form, teamName: team?.name || '', branchName: branch?.name || '', reportsToName: manager?.name || '' };
      if (isEdit) { await companyAPI.updateEmployee(id!, payload); toast.success('Employee updated'); }
      else { await companyAPI.createEmployee(payload); toast.success('Employee added'); }
      navigate('/employees');
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/employees')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{isEdit ? 'Edit Employee' : 'Add Employee'}</h1>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="form-page-wrap">
        <div className="form-page-header">
          <div className="form-page-icon">{isEdit ? <Edit3 size={24} /> : <UserPlus size={24} />}</div>
          <div><h2 className="form-page-title">{isEdit ? 'Edit Employee' : 'Add Employee'}</h2><p className="form-page-desc">{isEdit ? 'Update employee details below.' : 'Search for an existing candidate to add as an employee.'}</p></div>
        </div>
        <form onSubmit={submit}>
              {/* Candidate search — only for new employees */}
              {!isEdit && (
              <div className="form-section">
                <div className="form-section-label"><Search size={13} /> Link Candidate Account <span className="req">*</span></div>
                <div className="form-group" style={{ position: 'relative' }}>
                  <label className="form-label">Search Candidate</label>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input className="form-input" style={{ paddingLeft: 34 }} value={candidateQuery} onChange={e => searchCandidates(e.target.value)} placeholder="Search by name, email, or alias..." autoFocus />
                  </div>
                  {showCandidateResults && candidateResults.length > 0 && (
                    <div className="cp-emp-dropdown">
                      {candidateResults.map(c => (
                        <div key={c._id} className="cp-emp-option" onClick={() => pickCandidate(c)}>
                          <div className="cp-emp-option-avatar">{c.name?.charAt(0)}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500 }}>{c.name}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{c.globalAlias} &middot; {c.email}{c.headline ? ` · ${c.headline}` : ''}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {showCandidateResults && candidateResults.length === 0 && !candidateSearching && candidateQuery.length >= 2 && (
                    <div className="cp-emp-dropdown" style={{ padding: 'var(--space-3)', color: 'var(--text-muted)', textAlign: 'center', fontSize: 'var(--text-sm)' }}>No candidates found</div>
                  )}
                </div>
                {selectedCandidate && (
                  <div className="form-selected-card">
                    <div className="form-selected-avatar">{selectedCandidate.name?.charAt(0)}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{selectedCandidate.name}</div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{selectedCandidate.globalAlias} &middot; {selectedCandidate.email}</div>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={clearCandidate} style={{ fontSize: 'var(--text-xs)' }}>Change</button>
                  </div>
                )}
              </div>
              )}

              <div className="form-section">
                <div className="form-section-label"><User size={13} /> Basic Information</div>
                <div className="form-page-grid">
                  <div className="form-group"><label className="form-label">Employee ID</label><input className="form-input" value={form.employeeId} onChange={e => sf('employeeId', e.target.value)} placeholder="e.g., EMP-001" /></div>
                  <div className="form-group"><label className="form-label">Full Name <span className="req">*</span></label><input className="form-input" value={form.name} readOnly style={{ opacity: 0.7, cursor: 'not-allowed' }} placeholder="Auto-filled from candidate" /></div>
                  <div className="form-group"><label className="form-label">Email <span className="req">*</span></label><input className="form-input" value={form.email} readOnly style={{ opacity: 0.7, cursor: 'not-allowed' }} placeholder="Auto-filled from candidate" /></div>
                  <div className="form-group"><label className="form-label">Company Email <span className="req">*</span></label><input className="form-input" type="email" value={form.companyEmail} onChange={e => sf('companyEmail', e.target.value)} placeholder="user@company.com" /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} readOnly style={{ opacity: 0.7, cursor: 'not-allowed' }} placeholder="Auto-filled from candidate" /></div>
                </div>
              </div>

              <div className="form-section">
                <div className="form-section-label"><Briefcase size={13} /> Role & Team</div>
                <div className="form-page-grid">
                  <div className="form-group"><label className="form-label">Role <span className="req">*</span></label>
                    <select className="form-input" value={form.role} onChange={e => sf('role', e.target.value)}>
                      <option value="">Select role</option>
                      {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Team</label>
                    <select className="form-input" value={form.teamId} onChange={e => sf('teamId', e.target.value)}>
                      <option value="">No team</option>
                      {teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Branch <span className="req">*</span></label>
                    <select className="form-input" value={form.branchId} onChange={e => sf('branchId', e.target.value)}>
                      <option value="">Select branch</option>
                      {branches.map((b: any) => <option key={b._id} value={b._id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e => sf('department', e.target.value)} placeholder="e.g., Engineering" /></div>
                  <div className="form-group"><label className="form-label">Reports To</label>
                    <select className="form-input" value={form.reportsTo} onChange={e => sf('reportsTo', e.target.value)}>
                      <option value="">No manager</option>
                      {allEmployees.filter((e: any) => e._id !== id).map((e: any) => <option key={e._id} value={e._id}>{e.name} {e.role ? `(${e.role})` : ''}</option>)}
                    </select>
                  </div>
                </div>
              </div>

          <div className="form-page-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/employees')}>Cancel</button>
            <button className="btn btn-primary" disabled={submitting || (!isEdit && !selectedCandidate)}><Check size={14} /> {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Employee'}</button>
          </div>
        </form>
        </div>
      </div>
    </>
  );
}
