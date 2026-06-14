import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Clock, Calendar } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { connectsAPI } from '../services/api';

export default function ConnectDetailViewPage() {
  const { alias, connectId } = useParams<{ alias: string; connectId: string }>();
  const navigate = useNavigate();
  const [cn, setCn] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!connectId) return;
    connectsAPI.getById(connectId)
      .then((r: any) => setCn(r.data))
      .catch(() => toast.error('Failed to load connect'))
      .finally(() => setLoading(false));
  }, [connectId]);

  if (loading) return <div className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div className="spinner" /></div>;
  if (!cn) return <div className="app-content"><div className="empty-state"><div className="empty-state-title">Connect not found</div></div></div>;

  const isReviewed = cn.status === 'reviewed';
  const name = cn.fromName || 'Unknown';
  const initial = name.charAt(0).toUpperCase();
  const connectTitle = cn.createdAt
    ? new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Connect';

  return (
    <>
      <header className="app-header">
        <div className="header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/talent-pool/${alias}/connects`)}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{connectTitle}</h1>
        </div>
        <div className="header-right">
          {isReviewed
            ? <span className="badge badge-green"><CheckCircle size={10} /> Posted</span>
            : <span className="badge badge-orange"><Clock size={10} /> Under Review</span>
          }
        </div>
      </header>

      <div className="app-content page-enter">
        {/* Employee info */}
        <div className="cr-employee">
          <div className="cn-list-avatar">{initial}</div>
          <div>
            <div className="cr-employee-name">{name}</div>
            <div className="cr-employee-meta">
              {cn.period && <span className="cn-list-tag">{cn.period}</span>}
              {cn.reflectionPeriod && <span className="cn-list-tag"><Calendar size={9} /> {cn.reflectionPeriod}</span>}
              {cn.createdAt && <span className="cn-list-tag">{new Date(cn.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
            </div>
          </div>
        </div>

        {/* Reflect on the past */}
        {cn.reflectPast?.length > 0 && (
          <div className="cr-section-block">
            <h3 className="cr-block-title">Reflect on the past</h3>
            <p className="cr-block-sub">What results did they deliver, and how did they do it?</p>
            {cn.reflectPast.map((sec: any, i: number) => (
              <div key={sec._id || i} className="cr-md-box">
                <ReactMarkdown>{sec.body}</ReactMarkdown>
              </div>
            ))}
          </div>
        )}

        {/* Reflect on setbacks */}
        {cn.reflectSetbacks && (
          <div className="cr-section-block">
            <h3 className="cr-block-title">Reflect on recent setbacks</h3>
            <div className="cr-md-box"><ReactMarkdown>{cn.reflectSetbacks}</ReactMarkdown></div>
          </div>
        )}

        {/* Plan for the future */}
        {cn.planFuture?.length > 0 && (
          <div className="cr-section-block">
            <h3 className="cr-block-title">Plan for the future</h3>
            <p className="cr-block-sub">What are their goals for the upcoming period?</p>
            {cn.planFuture.map((sec: any, i: number) => (
              <div key={sec._id || i} className="cr-md-box">
                <ReactMarkdown>{sec.body}</ReactMarkdown>
              </div>
            ))}
          </div>
        )}

        {/* Actions & behaviors */}
        {cn.planActions && (
          <div className="cr-section-block">
            <h3 className="cr-block-title">Actions &amp; behaviors</h3>
            <div className="cr-md-box"><ReactMarkdown>{cn.planActions}</ReactMarkdown></div>
          </div>
        )}

        {/* Legacy: plain comment only */}
        {!cn.reflectPast?.length && !cn.planFuture?.length && !cn.reflectSetbacks && !cn.planActions && cn.comment && (
          <div className="cr-section-block">
            <h3 className="cr-block-title">Self-Review</h3>
            <div className="cr-md-box"><ReactMarkdown>{cn.comment}</ReactMarkdown></div>
          </div>
        )}

        {/* Manager review */}
        {isReviewed && cn.managerComment && (
          <div className="cr-section-block cr-manager-block">
            <h3 className="cr-block-title" style={{ color: 'var(--success)' }}><CheckCircle size={14} /> Manager Review</h3>
            <div className="cr-md-box"><ReactMarkdown>{cn.managerComment}</ReactMarkdown></div>
          </div>
        )}
      </div>
    </>
  );
}
