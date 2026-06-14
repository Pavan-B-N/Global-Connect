import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, CheckCircle, AlertCircle, ChevronRight, MessageSquare } from 'lucide-react';
import { connectsAPI } from '../services/api';

export default function FeedbackPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'pending' | 'reviewed'>('pending');

  useEffect(() => {
    Promise.all([
      connectsAPI.pending().then((r: any) => setPending(r.data || [])).catch(() => setPending([])),
      connectsAPI.byMe().then((r: any) => setHistory(r.data || [])).catch(() => setHistory([])),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  const list = tab === 'pending' ? pending : history;

  return (
    <>
      <header className="app-header">
        <div className="header-left"><h1 className="header-title">Connects</h1></div>
        <div className="header-right">
          {pending.length > 0 && <span className="badge badge-orange"><AlertCircle size={10} /> {pending.length} pending</span>}
        </div>
      </header>

      <div className="req-main-tabs">
        <button className={`req-main-tab ${tab === 'pending' ? 'active' : ''}`} onClick={() => setTab('pending')}>
          <Clock size={15} /> Pending
          {pending.length > 0 && <span className="req-main-tab-count">{pending.length}</span>}
        </button>
        <button className={`req-main-tab ${tab === 'reviewed' ? 'active' : ''}`} onClick={() => setTab('reviewed')}>
          <CheckCircle size={15} /> Reviewed
          {history.length > 0 && <span className="req-main-tab-count">{history.length}</span>}
        </button>
      </div>

      <div className="app-content page-enter">
        {list.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 'var(--space-8)' }}>
            <div className="empty-state-icon">{tab === 'pending' ? <CheckCircle size={28} /> : <MessageSquare size={28} />}</div>
            <div className="empty-state-title">{tab === 'pending' ? 'All caught up!' : 'No reviewed connects'}</div>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
              {tab === 'pending' ? 'No pending connects from your team.' : 'Reviewed connects will appear here.'}
            </p>
          </div>
        ) : (
          <div className="cn-list">
            {list.map((cn: any) => {
              const name = cn.fromName || cn.toName || 'Unknown';
              const initial = name.charAt(0).toUpperCase();
              const isPending = tab === 'pending';
              const title = cn.createdAt
                ? new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                : 'Connect';
              const preview = cn.reflectPast?.[0]?.body || cn.comment || '';

              return (
                <div key={cn._id} className="cn-list-card" onClick={() => navigate(`/connects/${cn._id}`)}>
                  <div className="cn-list-card-top">
                    <div className="cn-list-card-left">
                      <div className="cn-list-avatar">{initial}</div>
                      <div>
                        <div className="cn-list-name">{name}</div>
                        <div className="cn-list-title">{title}</div>
                      </div>
                    </div>
                    <div className="cn-list-card-right">
                      {isPending
                        ? <span className="badge badge-orange" style={{ fontSize: 10 }}><Clock size={9} /> Pending</span>
                        : <span className="badge badge-green" style={{ fontSize: 10 }}><CheckCircle size={9} /> Reviewed</span>
                      }
                      <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                  <div className="cn-list-meta">
                    {cn.period && <span className="cn-list-tag">{cn.period}</span>}
                    {cn.reflectionPeriod && <span className="cn-list-tag">{cn.reflectionPeriod}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
