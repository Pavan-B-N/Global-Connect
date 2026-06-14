import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, UsersRound, Edit3, Trash2, Users, Plus } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      const [tRes, eRes] = await Promise.all([companyAPI.teams(), companyAPI.employees()]);
      const teams = (tRes as any).data || [];
      const found = teams.find((t: any) => t._id === id);
      setTeam(found || null);
      const allEmps = (eRes as any).data || [];
      setMembers(allEmps.filter((e: any) => e.teamId === id));
    } catch { toast.error('Failed to load team'); }
    finally { setLoading(false); }
  };

  const removeTeam = async () => {
    if (!confirm('Delete this team? Employees will remain but lose their team assignment.')) return;
    try { await companyAPI.deleteTeam(id!); toast.success('Team deleted'); navigate('/teams'); }
    catch (err: any) { toast.error(err.message); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;
  if (!team) return <div className="app-content"><p style={{ color: 'var(--text-muted)' }}>Team not found</p></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/teams')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{team.name}</h1>
        </div>
        <div className="header-right">
          <Link to={`/teams/${id}/edit`} className="btn btn-secondary btn-sm"><Edit3 size={14} /> Edit</Link>
          <button className="btn btn-ghost btn-sm" onClick={removeTeam} style={{ color: 'var(--error)' }}><Trash2 size={14} /> Delete</button>
        </div>
      </header>
      <div className="app-content page-enter">
        {/* Team info */}
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div className="cp-team-avatar" style={{ width: 48, height: 48 }}><UsersRound size={22} /></div>
            <div>
              <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>{team.name}</h2>
              {team.description && <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', marginTop: 4 }}>{team.description}</p>}
            </div>
          </div>
        </div>

        {/* Members */}
        <div className="card">
          <div className="card-header">
            <span className="card-title"><Users size={18} style={{ marginRight: 8 }} />Team Members ({members.length})</span>
            <Link to="/employees/new" className="btn btn-primary btn-sm"><Plus size={14} /> Add Employee</Link>
          </div>
          {members.length > 0 ? (
            <table className="data-table">
              <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Location</th><th style={{ width: 60 }}></th></tr></thead>
              <tbody>
                {members.map((e: any) => (
                  <tr key={e._id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>{e.employeeId || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{e.name}</td>
                    <td>{e.email}</td>
                    <td>{e.role ? <span className={`badge ${['Manager', 'Hiring Manager', 'Project Manager', 'Director', 'VP', 'CXO'].includes(e.role) ? 'badge-purple' : 'badge-blue'}`}>{e.role}</span> : '—'}</td>
                    <td>{e.location || '—'}</td>
                    <td><Link to={`/employees/${e._id}/edit`} className="btn btn-ghost btn-sm" title="Edit"><Edit3 size={14} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
              <div className="empty-state-icon"><Users size={24} /></div>
              <div className="empty-state-title">No members yet</div>
              <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>Assign employees to this team when adding or editing employees</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
