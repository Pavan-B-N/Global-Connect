import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import HealthPage from './pages/HealthPage';
import SettingsPage from './pages/SettingsPage';
import { monitor } from './services/api';

function App() {
  const [authenticated, setAuthenticated] = useState(monitor.isAuthenticated());

  useEffect(() => {
    const handler = () => setAuthenticated(monitor.isAuthenticated());
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const onLogin = () => setAuthenticated(true);
  const onLogout = () => { monitor.logout(); setAuthenticated(false); };

  if (!authenticated) return <LoginPage onLogin={onLogin} />;

  return (
    <BrowserRouter>
      <Layout onLogout={onLogout}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/health" element={<HealthPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
