import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RequisitionsPage from './pages/RequisitionsPage';
import PostRequisitionPage from './pages/PostRequisitionPage';
import RequisitionDetailPage from './pages/RequisitionDetailPage';
import TalentPoolPage from './pages/TalentPoolPage';
import CandidateProfilePage from './pages/CandidateProfilePage';
import FeedbackPage from './pages/FeedbackPage';
import ConnectReviewPage from './pages/ConnectReviewPage';
import ConnectDetailViewPage from './pages/ConnectDetailViewPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="auth-page"><div className="spinner" style={{ width: 40, height: 40 }} /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated && !loading ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<RequisitionsPage />} />
        <Route path="requisitions/new" element={<PostRequisitionPage />} />
        <Route path="requisitions/:id" element={<RequisitionDetailPage />} />
        <Route path="talent-pool" element={<TalentPoolPage />} />
        <Route path="talent-pool/:alias" element={<Navigate to="overview" replace />} />
        <Route path="talent-pool/:alias/overview" element={<CandidateProfilePage />} />
        <Route path="talent-pool/:alias/connects" element={<CandidateProfilePage />} />
        <Route path="talent-pool/:alias/connects/:connectId" element={<ConnectDetailViewPage />} />
        <Route path="connects" element={<FeedbackPage />} />
        <Route path="connects/:id" element={<ConnectReviewPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
