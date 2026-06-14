import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Mail, User } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RecruitersPage() {
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  const load = async () => {
    try {
      const r: any = await companyAPI.recruiters();
      setRecruiters(r.data || []);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Recruiters</h1><span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginLeft: 8 }}>{recruiters.length}</span></div>
        <div className="header-right"><Link to="/recruiters/grant" className="btn btn-primary"><UserPlus size={16} /> Grant Access</Link></div>
      </header>
      <div className="app-content page-enter">
        {recruiters.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon"><UserPlus size={28} /></div>
            <div className="empty-state-title">No recruiters yet</div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>Grant recruiter access to employees</p>
            <Link to="/recruiters/grant" className="btn btn-primary"><UserPlus size={16} /> Grant Access</Link>
          </div>
        )}

        {recruiters.length > 0 && (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Company Email</th><th>Role</th><th>Branch</th><th>Status</th></tr></thead>
            <tbody>
              {recruiters.map((r: any) => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 600 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><User size={14} />{r.name}</div></td>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Mail size={12} style={{ color: 'var(--text-muted)' }} />{r.companyEmail || r.email}</div></td>
                  <td>{r.role || '—'}</td>
                  <td>{r.branchName || '—'}</td>
                  <td><span className={`badge ${!r.isActive ? 'badge-red' : 'badge-green'}`}>{!r.isActive ? 'Inactive' : 'Active'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}