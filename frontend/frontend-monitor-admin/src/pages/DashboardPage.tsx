import { useEffect, useState, useCallback } from 'react';
import { monitor, ServiceHealth, PlatformStats } from '../services/api';

export default function DashboardPage() {
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    const [svcResults, statsData] = await Promise.all([
      monitor.checkAllServices(),
      monitor.getStats().catch(() => null),
    ]);
    setServices(svcResults);
    if (statsData) setStats(statsData);
    setLastCheck(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [refresh]);

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const totalCount = services.length;
  const allHealthy = healthyCount === totalCount && totalCount > 0;
  const avgLatency = services.length ? Math.round(services.reduce((a, s) => a + s.latency, 0) / services.length) : 0;

  if (loading) return <Skeleton />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Dashboard</h2>
        {lastCheck && <span className="text-xs text-gray-500">Last check: {lastCheck.toLocaleTimeString()} · auto-refresh 30s</span>}
      </div>

      {/* Overall status banner */}
      <div className={`rounded-lg p-5 mb-6 border ${allHealthy ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">{allHealthy ? '✅' : '⚠️'}</span>
          <div>
            <p className={`text-lg font-semibold ${allHealthy ? 'text-success' : 'text-danger'}`}>
              {allHealthy ? 'All Systems Operational' : `${totalCount - healthyCount} Service(s) Down`}
            </p>
            <p className="text-sm text-gray-500">{healthyCount}/{totalCount} services healthy · Avg latency: {avgLatency}ms</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Services Healthy" value={`${healthyCount}/${totalCount}`} color={allHealthy ? 'text-success' : 'text-warning'} />
        <KpiCard label="Avg Latency" value={`${avgLatency}ms`} color={avgLatency > 500 ? 'text-warning' : 'text-gray-100'} />
        {stats && <>
          <KpiCard label="Companies" value={String(stats.companies)} />
          <KpiCard label="Candidates" value={String(stats.candidates)} />
        </>}
        {!stats && <>
          <KpiCard label="Recruiters" value="—" />
          <KpiCard label="Pending" value="—" />
        </>}
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KpiCard label="Recruiters" value={String(stats.recruiters)} />
          <KpiCard label="Pending Requests" value={String(stats.pendingRequests)} color={stats.pendingRequests > 0 ? 'text-warning' : 'text-gray-100'} />
        </div>
      )}

      {/* Service Overview */}
      <div className="bg-surface-light border border-gray-800 rounded-lg p-5">
        <h3 className="text-sm font-medium text-gray-400 mb-4">Service Status Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {services.map(svc => (
            <div key={svc.name} className={`flex items-center justify-between p-3 rounded-lg border ${svc.status === 'healthy' ? 'border-gray-800 bg-surface' : 'border-red-500/30 bg-red-500/5'}`}>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${svc.status === 'healthy' ? 'bg-success' : 'bg-danger'}`} />
                <span className="text-sm text-gray-300">{svc.name}</span>
              </div>
              <span className="text-xs text-gray-500 font-mono">{svc.latency}ms</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, color = 'text-gray-100' }: { label: string; value: string; color?: string }) {
  return (
    <div className="bg-surface-light border border-gray-800 rounded-lg p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 bg-surface-light rounded w-40" />
      <div className="h-20 bg-surface-light rounded-lg" />
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-surface-light rounded-lg" />)}
      </div>
    </div>
  );
}
