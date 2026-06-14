import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Send, Clock, CheckCircle, AlertCircle, MessageSquare, Plus,
} from 'lucide-react';
import { connectsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_CFG: Record<string, { label: string; color: string; icon: any }> = {
  submitted: { label: 'Under Review', color: 'var(--warning)', icon: Clock },
  reviewed: { label: 'Posted', color: 'var(--success)', icon: CheckCircle },
  draft: { label: 'Draft', color: 'var(--text-muted)', icon: AlertCircle },
};

export default function ConnectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [manager, setManager] = useState<any>(null);
  const [connects, setConnects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const activeTab = location.pathname.includes('/under-review') ? 'submitted' : location.pathname.includes('/posted') ? 'reviewed' : 'new';

  useEffect(() => {
    Promise.all([
      connectsAPI.managerInfo().then((r: any) => setManager(r.data)).catch(() => setManager(null)),
      connectsAPI.myConnects().then((r: any) => setConnects(r.data || [])).catch(() => setConnects([])),
    ]).finally(() => setLoading(false));
  }, []);

  const underReviewCount = connects.filter(c => c.status === 'submitted').length;
  const postedCount = connects.filter(c => c.status === 'reviewed').length;
  const filtered = activeTab === 'new' ? [] : connects.filter(c => c.status === activeTab);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <h1 className="header-title">Connects</h1>
        </div>
      </header>

      <div className="ap-tabs">
        <button className={`ap-tab${activeTab === 'new' ? ' active' : ''}`} onClick={() => navigate('/connects')}>
          New Connect
        </button>
        <button className={`ap-tab${activeTab === 'submitted' ? ' active' : ''}`} onClick={() => navigate('/connects/under-review')}>
          Under Review <span className="ap-tab-count">{underReviewCount}</span>
        </button>
        <button className={`ap-tab${activeTab === 'reviewed' ? ' active' : ''}`} onClick={() => navigate('/connects/posted')}>
          Posted <span className="ap-tab-count">{postedCount}</span>
        </button>
      </div>

      <div className="app-content page-enter">
        {activeTab === 'new' && (
          <div className="cn-cta-center">
            {manager ? (
              <>
                <div className="cn-cta-icon"><Send size={28} /></div>
                <h2 className="cn-cta-title">Create a new Connect</h2>
                <p className="cn-cta-desc">
                  Hey <strong>{user?.name}</strong>, you are working at <strong>{manager.companyName || 'your company'}</strong> and
                  your manager is <strong>{manager.name}</strong>. Create a new Connect to reflect on your work and plan ahead.
                </p>
                <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} onClick={() => navigate('/connects/new')}>
                  <Plus size={14} /> Create New Connect
                </button>
              </>
            ) : (
              <>
                <div className="cn-cta-icon" style={{ color: 'var(--warning)' }}><AlertCircle size={28} /></div>
                <h2 className="cn-cta-title">Join a company first</h2>
                <p className="cn-cta-desc">
                  To create a Connect, you need to be part of a company with a reporting manager assigned.
                  If you're currently working somewhere, ask your company admin to add your profile to their organization.
                </p>
              </>
            )}
          </div>
        )}

        {activeTab !== 'new' && filtered.length === 0 && (
          <div className="cn-cta-card">
            <div className="cn-cta-icon"><MessageSquare size={28} /></div>
            <h2 className="cn-cta-title">No {activeTab === 'submitted' ? 'under review' : 'posted'} connects</h2>
            <p className="cn-cta-desc">{activeTab === 'submitted' ? 'All your connects have been reviewed.' : 'Submit a Connect to your manager to see it here.'}</p>
          </div>
        )}

        {activeTab !== 'new' && filtered.length > 0 && (
          <div className="cn-history">
            {filtered.map((cn: any) => {
              const cfg = STATUS_CFG[cn.status] || STATUS_CFG.submitted;
              const Icon = cfg.icon;
              const title = cn.createdAt
                ? new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                : 'Connect';
              const preview = cn.reflectPast?.[0]?.body || cn.comment || '';
              return (
                <div key={cn._id} className="cn-card" onClick={() => navigate(`/connects/${cn._id}`)}>
                  <div className="cn-card-row">
                    <div className="cn-card-left">
                      <h3 className="cn-card-title">{title}</h3>
                      {cn.period && <span className="cn-tag">{cn.period}</span>}
                    </div>
                    <div className="cn-card-right">
                      <span className="cn-status" style={{ color: cfg.color }}><Icon size={12} /> {cfg.label}</span>
                    </div>
                  </div>
                  {preview && (
                    <p className="cn-card-text cn-card-preview">
                      {preview.slice(0, 160)}{preview.length > 160 ? '...' : ''}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
