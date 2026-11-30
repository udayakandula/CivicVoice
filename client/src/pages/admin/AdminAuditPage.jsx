import { useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '../../components/common/States.jsx';
import { adminService } from '../../services/domainServices.js';

export function AdminAuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminService
      .getAuditLogs({ limit: 50 })
      .then((res) => setLogs(res.logs || []))
      .catch((err) => setError(err.message || 'Unable to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading immutable audit history…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-900">Immutable Audit Log</h2>
        <p className="text-sm text-slate-600">
          Every complaint action, assignment, rejection, duplicate flag, and dataset change is recorded append-only.
        </p>
      </div>

      <div className="civic-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Reason / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy-900">
                    {log.actorName} ({log.actorRole})
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-civic-teal">{log.action}</td>
                  <td className="px-4 py-3 font-mono">
                    {log.targetType}: {log.targetId}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
