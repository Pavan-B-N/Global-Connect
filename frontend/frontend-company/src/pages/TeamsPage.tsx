import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UsersRound, Plus, Users } from 'lucide-react';
import { companyAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function TeamsPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [members, setMembers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  const load = async () => {
    try {
      const [tRes, eRes] = await Promise.all([companyAPI.teams(), companyAPI.employees()]);
      const t = (tRes as any).data || [];
      const e = (eRes as any).data || [];
      setTeams(t);
      const counts: Record<string, number> = {};
      e.forEach((emp: any) => { if (emp.teamId) counts[emp.teamId] = (counts[emp.teamId] || 0) + 1; });
      setMembers(counts);
    } catch { toast.error('Failed to load teams'); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Teams</h1><span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginLeft: 8 }}>{teams.length} team{teams.length !== 1 ? 's' : ''}</span></div>
        <div className="header-right"><Link to="/teams/new" className="btn btn-primary"><Plus size={16} /> New Team</Link></div>
      </header>
      <div className="app-content page-enter">
        {teams.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon"><UsersRound size={28} /></div>
            <div className="empty-state-title">No teams yet</div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>Create teams to organize your hiring structure</p>
            <Link to="/teams/new" className="btn btn-primary"><Plus size={16} /> Create First Team</Link>
          </div>
        )}

        {teams.length > 0 && (
          <div className="cp-team-grid">
            {teams.map((t: any) => (
              <Link key={t._id} to={`/teams/${t._id}`} className="card cp-team-card" style={{ textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}>
                <div className="cp-team-card-top">
                  <div className="cp-team-avatar"><UsersRound size={18} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 className="cp-team-name">{t.name}</h3>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      <Users size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />{members[t._id] || 0} member{(members[t._id] || 0) !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
                {t.description && <p className="cp-team-desc">{t.description}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}