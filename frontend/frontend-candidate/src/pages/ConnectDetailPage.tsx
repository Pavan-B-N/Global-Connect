import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle, Calendar, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { connectsAPI } from '../services/api';

const STATUS_CFG: Record<string, { label: string; color: string; icon: any }> = {
  submitted: { label: 'Pending Review', color: 'var(--warning)', icon: Clock },
  reviewed: { label: 'Reviewed', color: 'var(--success)', icon: CheckCircle },
  draft: { label: 'Draft', color: 'var(--text-muted)', icon: Clock },
};

export default function ConnectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [connect, setConnect] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    connectsAPI.getById(id)
      .then((r: any) => setConnect(r.data))
      .catch(() => setConnect(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!connect) return <div className="app-content"><div className="empty-state"><div className="empty-state-title">Connect not found</div></div></div>;

  const cfg = STATUS_CFG[connect.status] || STATUS_CFG.submitted;
  const Icon = cfg.icon;
  const connectTitle = connect.createdAt
    ? new Date(connect.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Connect';

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/connects/under-review')}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{connectTitle}</h1>
        </div>
        <div className="header-right">
          <span className="cn-status" style={{ color: cfg.color }}><Icon size={14} /> {cfg.label}</span>
        </div>
      </header>

      <div className="app-content page-enter">
        {/* Meta */}
        <div className="cn-detail-meta-row">
          {connect.period && <span className="cn-tag">{connect.period}</span>}
          {connect.reflectionPeriod && <span className="cn-tag"><Calendar size={10} /> {connect.reflectionPeriod}</span>}
          {connect.toName && <span className="cn-tag"><User size={10} /> Manager: {connect.toName}</span>}
          <span className="cn-tag">{new Date(connect.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>

        {/* Reflect on the past */}
        {connect.reflectPast?.length > 0 && (
          <div className="cn-detail-section">
            <h3 className="cn-section-title">Reflect on the past</h3>
            <p className="cn-section-sub">What results did you deliver, and how did you do it?</p>
            {connect.reflectPast.map((sec: any, i: number) => (
              <div key={sec._id || i} className="cn-md-preview">
                <ReactMarkdown>{sec.body}</ReactMarkdown>
              </div>
            ))}
          </div>
        )}

        {/* Reflect on setbacks */}
        {connect.reflectSetbacks && (
          <div className="cn-detail-section">
            <h3 className="cn-section-title">Reflect on recent setbacks</h3>
            <div className="cn-md-preview"><ReactMarkdown>{connect.reflectSetbacks}</ReactMarkdown></div>
          </div>
        )}

        {/* Plan for the future */}
        {connect.planFuture?.length > 0 && (
          <div className="cn-detail-section">
            <h3 className="cn-section-title">Plan for the future</h3>
            <p className="cn-section-sub">What are your goals for the upcoming period?</p>
            {connect.planFuture.map((sec: any, i: number) => (
              <div key={sec._id || i} className="cn-md-preview">
                <ReactMarkdown>{sec.body}</ReactMarkdown>
              </div>
            ))}
          </div>
        )}

        {/* Actions & behaviors */}
        {connect.planActions && (
          <div className="cn-detail-section">
            <h3 className="cn-section-title">Actions &amp; behaviors</h3>
            <div className="cn-md-preview"><ReactMarkdown>{connect.planActions}</ReactMarkdown></div>
          </div>
        )}

        {/* Legacy: just a comment */}
        {!connect.reflectPast?.length && !connect.planFuture?.length && !connect.reflectSetbacks && !connect.planActions && connect.comment && (
          <div className="cn-detail-section">
            <h3 className="cn-section-title">Self-Review</h3>
            <div className="cn-md-preview"><ReactMarkdown>{connect.comment}</ReactMarkdown></div>
          </div>
        )}

        {/* Manager comments — at the end */}
        {connect.status === 'reviewed' && connect.managerComment && (
          <div className="cn-detail-section cn-manager-section">
            <h3 className="cn-section-title" style={{ color: 'var(--success)' }}><CheckCircle size={14} /> Manager Comments</h3>
            <div className="cn-md-preview"><ReactMarkdown>{connect.managerComment}</ReactMarkdown></div>
          </div>
        )}
      </div>
    </>
  );
}
