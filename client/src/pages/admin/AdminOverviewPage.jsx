import { Activity, CheckCircle2, Clock, FileStack, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CategoryPill,
  DemoBadge,
  StatusBadge,
} from '../../components/common/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../../components/common/States.jsx';
import { adminService } from '../../services/domainServices.js';

export function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [recent, setRecent] = useState([]);
  const [health, setHealth] = useState(null);
  const [includeDemo, setIncludeDemo] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [anaRes, compRes, healthRes] = await Promise.all([
        adminService.getAnalytics({ includeDemo: includeDemo ? 'true' : 'false' }),
        adminService.listComplaints({
          limit: 6,
          includeDemo: includeDemo ? 'true' : 'false',
        }),
        adminService.getHealth(),
      ]);
      setAnalytics(anaRes.analytics);
      setRecent(compRes.complaints || []);
      setHealth(healthRes);
    } catch (err) {
      setError(err.message || 'Unable to load admin overview');
    } finally {
      setLoading(false);
    }
  }, [includeDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState message="Loading civic analytics…" />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!analytics) return null;

  const categoryEntries = Object.entries(analytics.byCategory || {});
  const statusEntries = Object.entries(analytics.byStatus || {});
  const maxCat = Math.max(1, ...categoryEntries.map(([, v]) => v));
  const maxStat = Math.max(1, ...statusEntries.map(([, v]) => v));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Analytics Overview</h2>
          <p className="text-sm text-slate-600">
            Real citizen submissions vs clearly tagged demo records.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900">
          <input
            type="checkbox"
            checked={includeDemo}
            onChange={(e) => setIncludeDemo(e.target.checked)}
            className="h-4 w-4 rounded text-civic-teal"
          />
          <span>Include Seeded Demo Data</span>
        </label>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-navy-50 p-3 text-navy-900">
            <FileStack className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Total Shown</p>
            <p className="text-2xl font-extrabold">{analytics.total}</p>
            <p className="text-[11px] text-slate-500">
              Real: {analytics.recordSeparation.realCitizenComplaints} &bull; Demo:{' '}
              {analytics.recordSeparation.demoSeedComplaints}
            </p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Open Queue</p>
            <p className="text-2xl font-extrabold">{analytics.openCount}</p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Resolved / Closed</p>
            <p className="text-2xl font-extrabold">{analytics.resolvedCount}</p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-teal-50 p-3 text-civic-teal">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Resolution Rate</p>
            <p className="text-2xl font-extrabold">{analytics.resolutionRatePercent}%</p>
          </div>
        </div>
      </div>

      {/* Category & Status Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="civic-card p-5">
          <h3 className="mb-4 text-lg font-extrabold text-navy-900">Complaints by Category</h3>
          {categoryEntries.length === 0 ? (
            <p className="text-sm text-slate-500">No complaints in selected view.</p>
          ) : (
            <div className="space-y-3">
              {categoryEntries.map(([cat, count]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-navy-900">
                    <span>{cat}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-civic-teal"
                      style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="civic-card p-5">
          <h3 className="mb-4 text-lg font-extrabold text-navy-900">Status Analytics</h3>
          {statusEntries.length === 0 ? (
            <p className="text-sm text-slate-500">No status records in selected view.</p>
          ) : (
            <div className="space-y-3">
              {statusEntries.map(([stat, count]) => (
                <div key={stat} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-navy-900">
                    <span>{stat}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-navy-800"
                      style={{ width: `${Math.round((count / maxStat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Complaints Table */}
      <section className="civic-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-lg font-extrabold text-navy-900">Recent Complaints</h3>
          <Link to="/admin/complaints" className="text-sm font-bold text-civic-teal hover:underline">
            View Full Queue →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Title & Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((c) => (
                <tr key={c.complaintId} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-bold">
                    <div>{c.complaintId}</div>
                    {c.isDemo && <DemoBadge />}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy-900">{c.title}</div>
                    <div className="text-xs text-slate-500">{c.addressText}</div>
                  </td>
                  <td className="px-4 py-3">
                    <CategoryPill category={c.category} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/complaints/${c.complaintId}`}
                      className="font-bold text-civic-teal hover:underline"
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Integration Status Summary */}
      {health && (
        <section className="civic-card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-extrabold text-navy-900">
            <ShieldAlert className="h-5 w-5 text-civic-teal" />
            <span>Configured Server Integrations</span>
          </h3>
          <div className="grid gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-bold text-slate-500 uppercase">Database</p>
              <p className="mt-1 font-semibold text-navy-900">{health.database?.mode}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-bold text-slate-500 uppercase">AI Intent</p>
              <p className="mt-1 font-semibold text-navy-900">{health.integrations?.ai?.provider}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-bold text-slate-500 uppercase">Cloud Speech</p>
              <p className="mt-1 font-semibold text-navy-900">
                {health.integrations?.speech?.cloudConfigured ? 'Google Cloud Active' : 'Browser / Fallback'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="font-bold text-slate-500 uppercase">Image Upload</p>
              <p className="mt-1 font-semibold text-navy-900">
                {health.integrations?.storage?.provider}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
