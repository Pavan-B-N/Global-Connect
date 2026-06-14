import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, Edit3, Trash2, Search } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { load(); }, []);
  const load = () => { companyAPI.employees().then((r: any) => setEmployees(r.data || [])).catch(() => toast.error('Failed to load employees')).finally(() => setLoading(false)); };

  const remove = async (id: string) => {
    if (!confirm('Remove this employee?')) return;
    try { await companyAPI.deleteEmployee(id); toast.success('Employee removed'); load(); }
    catch (err: any) { toast.error(err.message); }
  };

  const filtered = search.length >= 2
    ? employees.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.email.toLowerCase().includes(search.toLowerCase()) || (e.role || '').toLowerCase().includes(search.toLowerCase()))
    : employees;

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Employees</h1><span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginLeft: 8 }}>{employees.length}</span></div>
        <div className="header-right"><Link to="/employees/new" className="btn btn-primary"><Plus size={16} /> Add Employee</Link></div>
      </header>
      <div className="app-content page-enter">
        {employees.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon"><Users size={28} /></div>
            <div className="empty-state-title">No employees yet</div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>Add your employees to manage roles and grant recruiter access</p>
            <Link to="/employees/new" className="btn btn-primary"><Plus size={16} /> Add First Employee</Link>
          </div>
        )}

        {employees.length > 0 && (
          <>
            <div style={{ marginBottom: 'var(--space-3)', position: 'relative', maxWidth: 340 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="form-input" style={{ paddingLeft: 34 }} placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <table className="data-table">
              <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Team</th><th>Department</th><th>Branch</th><th style={{ width: 80 }}></th></tr></thead>
              <tbody>
                {filtered.map((e: any) => (
                  <tr key={e._id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>{e.employeeId || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{e.name}</td>
                    <td>{e.companyEmail || e.email}</td>
                    <td>{e.role ? <span className={`badge ${['Manager', 'Hiring Manager', 'Project Manager', 'Director', 'VP', 'CXO'].includes(e.role) ? 'badge-purple' : 'badge-blue'}`}>{e.role}</span> : '—'}</td>
                    <td>{e.teamName || '—'}</td>
                    <td>{e.department || '—'}</td>
                    <td>{e.branchName || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <Link to={`/employees/${e._id}/edit`} className="btn btn-ghost btn-sm" title="Edit"><Edit3 size={14} /></Link>
                        <button className="btn btn-ghost btn-sm" onClick={() => remove(e._id)} style={{ color: 'var(--error)' }} title="Remove"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-4)' }}>No matching employees</td></tr>}
              </tbody>
            </table>
          </>
        )}
      </div>
    </>
  );
}