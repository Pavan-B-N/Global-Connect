import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, UserPlus, Shield } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function GrantAccessPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const [empQuery, setEmpQuery] = useState('');
  const [empResults, setEmpResults] = useState<any[]>([]);
  const [empSearching, setEmpSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const debounceRef = useRef<any>(null);

  const searchEmployees = (q: string) => {
    setEmpQuery(q);
    setSelected(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) { setEmpResults([]); setShowResults(false); return; }
    debounceRef.current = setTimeout(async () => {
      setEmpSearching(true);
      try {
        const res: any = await companyAPI.searchEmployees(q);
        setEmpResults(res.data || []);
        setShowResults(true);
      } catch { setEmpResults([]); }
      finally { setEmpSearching(false); }
    }, 300);
  };

  const pickEmployee = (emp: any) => {
    setSelected(emp);
    setEmpQuery(emp.name);
    setShowResults(false);
  };

  const grantAccess = async () => {
    if (!selected) { toast.error('Please select an employee first'); return; }
    if (!selected.companyEmail) { toast.error('Employee must have a company email to get recruiter access'); return; }
    if (!selected.candidateId) { toast.error('Employee must have a linked candidate account'); return; }
    setSubmitting(true);
    try {
      await companyAPI.createRecruiter({ employeeId: selected._id });
      toast.success(`Recruiter access granted to ${selected.name}!`);
      navigate('/recruiters');
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/recruiters')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">Grant Recruiter Access</h1>
        </div>
      </header>
      <div className="app-content page-enter">
        <div className="form-page-wrap">
        <div className="form-page-header">
          <div className="form-page-icon"><Shield size={24} /></div>
          <div><h2 className="form-page-title">Grant Recruiter Access</h2><p className="form-page-desc">Search for an employee and grant them recruiter privileges on the platform.</p></div>
        </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Search Employee <span className="req">*</span></label>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input className="form-input" style={{ paddingLeft: 34 }} value={empQuery} onChange={e => searchEmployees(e.target.value)} placeholder="Search by name or email..." autoFocus />
              </div>
              {showResults && empResults.length > 0 && (
                <div className="cp-emp-dropdown">
                  {empResults.map(emp => (
                    <div key={emp._id} className="cp-emp-option" onClick={() => pickEmployee(emp)}>
                      <div className="cp-emp-option-avatar">{emp.name?.charAt(0)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500 }}>{emp.name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{emp.email} &middot; {emp.role || 'Employee'}{emp.teamName ? ` &middot; ${emp.teamName}` : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {showResults && empResults.length === 0 && !empSearching && empQuery.length >= 2 && (
                <div className="cp-emp-dropdown" style={{ padding: 'var(--space-3)', color: 'var(--text-muted)', textAlign: 'center', fontSize: 'var(--text-sm)' }}>No employees found</div>
              )}
            </div>

            {selected && (
              <div className="form-selected-card">
                <div className="form-selected-avatar">{selected.name?.charAt(0)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{selected.name}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{selected.email} &middot; {selected.role || 'Employee'}{selected.teamName ? ` · ${selected.teamName}` : ''}</div>
                </div>
              </div>
            )}

        <div className="form-page-actions">
          <button className="btn btn-ghost" onClick={() => navigate('/recruiters')}>Cancel</button>
          <button className="btn btn-primary" onClick={grantAccess} disabled={submitting || !selected}><UserPlus size={14} /> {submitting ? 'Granting...' : 'Grant Access'}</button>
        </div>
        </div>
      </div>
    </>
  );
}
