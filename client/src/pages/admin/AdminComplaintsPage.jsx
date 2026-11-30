import { Map, Search, Table } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CategoryPill,
  DemoBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/common/StatusBadge.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/States.jsx';
import { CivicMap } from '../../components/map/CivicMap.jsx';
import { adminService, civicDataService } from '../../services/domainServices.js';
import { ALL_STATUSES, SERVICE_MODULES } from '../../utils/constants.js';

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [viewMode, setViewMode] = useState('table');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    department: '',
    fromDate: '',
    toDate: '',
    recordScope: 'all', // all | real | demo
    page: 1,
  });

  useEffect(() => {
    civicDataService
      .getDepartments()
      .then((res) => setDepartments(res.departments || []))
      .catch(() => {});
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: 15,
        search: filters.search || undefined,
        status: filters.status || undefined,
        category: filters.category || undefined,
        department: filters.department || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
        includeDemo: filters.recordScope === 'real' ? 'false' : 'true',
        demoOnly: filters.recordScope === 'demo' ? 'true' : undefined,
      };
      const data = await adminService.listComplaints(params);
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load complaints queue');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">
            Complaints Queue ({pagination.total})
          </h2>
          <p className="text-sm text-slate-600">
            Filter, map, verify, assign departments, and manage workflow statuses.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-300 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${
              viewMode === 'table' ? 'bg-navy-900 text-white' : 'text-navy-800'
            }`}
          >
            <Table className="h-4 w-4" />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${
              viewMode === 'map' ? 'bg-navy-900 text-white' : 'text-navy-800'
            }`}
          >
            <Map className="h-4 w-4" />
            <span>Map View</span>
          </button>
        </div>
      </div>

      {/* Filters Grid */}
      <div className="civic-card grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-7">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search complaints"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            placeholder="Search ID, title, landmark…"
            className="civic-input pl-9 text-sm min-h-[42px]"
          />
        </div>

        <select
          aria-label="Status filter"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="civic-input text-sm min-h-[42px]"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Category filter"
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
          className="civic-input text-sm min-h-[42px]"
        >
          <option value="">All Categories</option>
          {SERVICE_MODULES.map((m) => (
            <option key={m.key} value={m.key}>
              {m.key}
            </option>
          ))}
        </select>

        <select
          aria-label="Department filter"
          value={filters.department}
          onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value, page: 1 }))}
          className="civic-input text-sm min-h-[42px]"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Record scope"
          value={filters.recordScope}
          onChange={(e) => setFilters((f) => ({ ...f, recordScope: e.target.value, page: 1 }))}
          className="civic-input text-sm min-h-[42px]"
        >
          <option value="all">Real + Demo</option>
          <option value="real">Real Citizen Only</option>
          <option value="demo">Demo Seed Only</option>
        </select>

        <div className="flex gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={filters.fromDate}
            onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value, page: 1 }))}
            className="civic-input px-2 text-xs min-h-[42px]"
          />
          <input
            type="date"
            aria-label="To date"
            value={filters.toDate}
            onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value, page: 1 }))}
            className="civic-input px-2 text-xs min-h-[42px]"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading complaints queue…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadComplaints} />
      ) : complaints.length === 0 ? (
        <EmptyState title="No complaints matched your filters" />
      ) : viewMode === 'map' ? (
        <div className="civic-card p-4">
          <CivicMap
            heightClass="h-[520px]"
            markers={complaints.map((c) => ({
              id: c.complaintId,
              coordinates: c.coordinates,
              title: `${c.complaintId} — ${c.title}`,
              subtitle: `${c.addressText} (${c.status})`,
              badge: c.category,
            }))}
          />
        </div>
      ) : (
        <div className="civic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Complaint ID</th>
                  <th className="px-4 py-3">Issue & Address</th>
                  <th className="px-4 py-3">Category / Priority</th>
                  <th className="px-4 py-3">Department / Assignee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Triage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold">
                      <div>{c.complaintId}</div>
                      {c.isDemo && <DemoBadge />}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-navy-900">{c.title}</div>
                      <div className="text-xs text-slate-500">{c.addressText}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <CategoryPill category={c.category} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-navy-900">
                        {c.department?.name || 'Unassigned'}
                      </div>
                      <div className="text-slate-500">{c.assignee?.name || '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/complaints/${c.complaintId}`}
                        className="civic-btn-primary px-3 py-1.5 text-xs min-h-[36px]"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            className="civic-btn-secondary text-sm"
          >
            Previous
          </button>
          <span className="text-sm font-semibold">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            className="civic-btn-secondary text-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
