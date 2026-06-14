import { monitor } from '../services/api';

export default function SettingsPage() {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Settings</h2>

      <div className="bg-surface-light border border-gray-800 rounded-lg p-5 mb-4 max-w-2xl">
        <h3 className="text-sm font-medium text-gray-400 mb-4">Platform Configuration</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Platform</span><p className="text-gray-200 font-semibold">Global Connect</p></div>
          <div><span className="text-gray-500">Version</span><p className="text-gray-200 font-semibold">1.0.0</p></div>
          <div><span className="text-gray-500">Environment</span><p className="text-gray-200 font-semibold">Development</p></div>
          <div><span className="text-gray-500">Monitor Port</span><p className="text-gray-200 font-semibold font-mono">3104</p></div>
        </div>
      </div>

      <div className="bg-surface-light border border-gray-800 rounded-lg p-5 max-w-2xl">
        <h3 className="text-sm font-medium text-gray-400 mb-4">Monitored Services</h3>
        <div className="space-y-2">
          {monitor.services.map(svc => (
            <div key={svc.name} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-b-0">
              <span className="text-sm text-gray-300">{svc.name}</span>
              <span className="text-xs text-gray-500 font-mono">{svc.url} (:{svc.port})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
