import { useEffect, useState, useCallback } from 'react';
import { monitor, ServiceHealth } from '../services/api';

export default function HealthPage() {
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const fetchHealth = useCallback(async () => {
    const results = await monitor.checkAllServices();
    setServices(results);
    setLastCheck(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchHealth();
    if (!autoRefresh) return;
    const timer = setInterval(fetchHealth, 15000);
    return () => clearInterval(timer);
  }, [fetchHealth, autoRefresh]);

  const healthyCount = services.filter(s => s.status === 'healthy').length;
  const totalCount = services.length;
  const allHealthy = healthyCount === totalCount && totalCount > 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Service Health</h2>
        <div className="flex items-center gap-3">
          {lastCheck && <span className="text-xs text-gray-500">{lastCheck.toLocaleTimeString()}</span>}
          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} className="accent-accent" />
            Auto-refresh (15s)
          </label>
          <button onClick={fetchHealth} className="px-4 py-1.5 bg-surface-light border border-gray-700 rounded text-sm text-gray-400 hover:text-gray-200">
            Refresh
          </button>
        </div>
      </div>

      {loading && services.length === 0 ? (
        <div className="text-gray-500">Loading...</div>
      ) : (
        <>
          {/* Overall status banner */}
          <div className={`rounded-lg p-5 mb-6 border ${allHealthy ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{allHealthy ? '✅' : '⚠️'}</span>
              <div>
                <p className={`text-lg font-semibold ${allHealthy ? 'text-success' : 'text-danger'}`}>
                  {allHealthy ? 'All Systems Operational' : `${totalCount - healthyCount} Service(s) Down`}
                </p>
                <p className="text-sm text-gray-500">{healthyCount}/{totalCount} services healthy</p>
              </div>
            </div>
          </div>

          {/* Service cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map(svc => (
              <ServiceCard key={svc.name} service={svc} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ServiceCard({ service }: { service: ServiceHealth }) {
  const healthy = service.status === 'healthy';
  return (
    <div className={`bg-surface-light border rounded-lg p-5 ${healthy ? 'border-gray-800' : 'border-red-500/30'}`}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-200">{service.name}</h3>
        <span className={`flex items-center gap-1.5 text-xs font-medium ${healthy ? 'text-success' : 'text-danger'}`}>
          <span className={`w-2 h-2 rounded-full ${healthy ? 'bg-success' : 'bg-danger'}`} />
          {service.status}
        </span>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-500">Latency</span>
          <span className={`${service.latency > 1000 ? 'text-warning' : 'text-gray-300'}`}>{service.latency}ms</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Port</span>
          <span className="text-gray-400 font-mono">{service.port}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">URL</span>
          <span className="text-gray-400 font-mono text-[10px]">{service.url}</span>
        </div>
        {service.uptime !== undefined && (
          <div className="flex justify-between">
            <span className="text-gray-500">Uptime</span>
            <span className="text-gray-300">{formatUptime(service.uptime)}</span>
          </div>
        )}
        {service.error && (
          <div className="mt-2 p-2 bg-red-500/10 rounded text-red-400 text-[11px]">{service.error}</div>
        )}
      </div>
    </div>
  );
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${Math.floor(seconds % 60)}s`;
}
