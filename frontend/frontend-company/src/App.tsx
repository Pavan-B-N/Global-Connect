import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import AddBranchPage from './pages/AddBranchPage';
import TeamsPage from './pages/TeamsPage';
import NewTeamPage from './pages/NewTeamPage';
import TeamDetailPage from './pages/TeamDetailPage';
import RecruitersPage from './pages/RecruitersPage';
import GrantAccessPage from './pages/GrantAccessPage';
import EmployeesPage from './pages/EmployeesPage';
import AddEmployeePage from './pages/AddEmployeePage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, loading, requirePasswordReset } = useAuth();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner" /></div>;
  if (!token) return <Navigate to="/login" replace />;
  if (requirePasswordReset) return <Navigate to="/reset-password" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/profile" replace />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/branches/new" element={<AddBranchPage />} />
        <Route path="profile/:tab" element={<ProfilePage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="employees/new" element={<AddEmployeePage />} />
        <Route path="employees/:id/edit" element={<AddEmployeePage />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="teams/new" element={<NewTeamPage />} />
        <Route path="teams/:id" element={<TeamDetailPage />} />
        <Route path="teams/:id/edit" element={<NewTeamPage />} />
        <Route path="recruiters" element={<RecruitersPage />} />
        <Route path="recruiters/grant" element={<GrantAccessPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
