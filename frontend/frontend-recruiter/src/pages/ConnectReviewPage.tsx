import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Clock, Send, Calendar, User, Eye, PenLine } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { connectsAPI } from '../services/api';

export default function ConnectReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [cn, setCn] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewTab, setReviewTab] = useState<'write' | 'preview'>('write');

  useEffect(() => {
    if (!id) return;
    connectsAPI.getById(id)
      .then((r: any) => setCn(r.data))
      .catch(() => toast.error('Failed to load connect'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async () => {
    if (!comment.trim()) { toast.error('Please add your review comments'); return; }
    setSubmitting(true);
    try {
      await connectsAPI.review(id!, { managerComment: comment.trim() });
      toast.success('Review posted!');
      navigate(-1);
    } catch (err: any) { toast.error(err.message || 'Failed to post review'); }
    finally { setSubmitting(false); }
  };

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
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}><ArrowLeft size={16} /></button>
          <h1 className="header-title">{connectTitle}</h1>
        </div>
        <div className="header-right">
          {isReviewed
            ? <span className="badge badge-green"><CheckCircle size={10} /> Reviewed</span>
            : <span className="badge badge-orange"><Clock size={10} /> Pending</span>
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

        {/* Manager review — already reviewed */}
        {isReviewed && cn.managerComment && (
          <div className="cr-section-block cr-manager-block">
            <h3 className="cr-block-title" style={{ color: 'var(--success)' }}><CheckCircle size={14} /> Your Review</h3>
            <div className="cr-md-box"><ReactMarkdown>{cn.managerComment}</ReactMarkdown></div>
          </div>
        )}

        {/* Manager review form — pending */}
        {!isReviewed && (
          <div className="cr-section-block cr-review-block">
            <h3 className="cr-block-title" style={{ color: 'var(--accent-primary)' }}>Your Review &amp; Comments</h3>
            <div className="cr-tab-bar">
              <button className={`cr-tab-btn ${reviewTab === 'write' ? 'active' : ''}`} onClick={() => setReviewTab('write')}><PenLine size={12} /> Write</button>
              <button className={`cr-tab-btn ${reviewTab === 'preview' ? 'active' : ''}`} onClick={() => setReviewTab('preview')}><Eye size={12} /> Preview</button>
            </div>
            {reviewTab === 'write' ? (
              <textarea
                className="cr-textarea"
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Write your feedback in markdown..."
                rows={8}
              />
            ) : (
              <div className="cr-md-box" style={{ minHeight: 120 }}>
                <ReactMarkdown>{comment || '*No content yet*'}</ReactMarkdown>
              </div>
            )}
            <div className="cr-form-footer">
              <button className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !comment.trim()}>
                {submitting ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <><Send size={14} /> Post Review</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
