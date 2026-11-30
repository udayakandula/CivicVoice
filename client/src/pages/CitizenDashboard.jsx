import {
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  MapPin,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintCard } from '../components/complaints/ComplaintCard.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/common/States.jsx';
import { CivicMap } from '../components/map/CivicMap.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { complaintService } from '../services/domainServices.js';
import { ALL_STATUSES, SERVICE_MODULES } from '../utils/constants.js';

export function CitizenDashboard() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { unreadCount } = useNotifications();

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [nearby, setNearby] = useState([]);
  const [includeDemoNearby, setIncludeDemoNearby] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    page: 1,
  });

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getMine({
        page: filters.page,
        limit: 8,
        status: filters.status || undefined,
        category: filters.category || undefined,
        search: filters.search || undefined,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load your complaints');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadNearby = useCallback(async () => {
    try {
      const data = await complaintService.getNearby({
        includeDemo: includeDemoNearby ? 'true' : 'false',
      });
      setNearby(data.complaints || []);
    } catch {
      // ignore nearby map failure silently without blocking dashboard
    }
  }, [includeDemoNearby]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    loadNearby();
  }, [loadNearby]);

  const activeCount = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Reopened'].includes(c.status)
  ).length;
  const resolvedCount = complaints.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-slate-600">
            Speak to report an issue, track complaints, or explore nearby civic reports.
          </p>
        </div>
        {user?.isDemo && (
          <span className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
            Demo Citizen Session (Isolated Demo Data)
          </span>
        )}
      </div>

      {/* Large Voice Assistant */}
      <VoiceAssistant
        onComplaintSubmitted={() => {
          loadComplaints();
          loadNearby();
        }}
      />

      {/* Status Summary Cards */}
      <section aria-label="Complaint summary metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-navy-50 p-3 text-navy-900">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">My Total Reports</p>
            <p className="text-2xl font-extrabold text-navy-900">{pagination.total}</p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Active / Open</p>
            <p className="text-2xl font-extrabold text-navy-900">{activeCount}</p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Resolved / Closed</p>
            <p className="text-2xl font-extrabold text-navy-900">{resolvedCount}</p>
          </div>
        </div>

        <div className="civic-card flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-teal-50 p-3 text-civic-teal">
            <MapPin className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Unread Updates</p>
            <p className="text-2xl font-extrabold text-navy-900">{unreadCount}</p>
          </div>
        </div>
      </section>

      {/* Quick Service Cards */}
      <section aria-label="Six civic service modules">
        <h2 className="mb-3 text-lg font-extrabold text-navy-900">Quick Service Modules</h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SERVICE_MODULES.map((mod) => (
            <Link
              key={mod.key}
              to={mod.route}
              className="civic-card flex flex-col justify-between p-4 transition hover:border-civic-teal"
            >
              <span className="text-xs font-bold uppercase text-civic-teal">{mod.key}</span>
              <span className="mt-1 font-bold text-navy-900">
                {mod.title[language] || mod.title['en-IN']}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Citizen Complaints List & Filters */}
      <section aria-label="My submitted complaints" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-navy-900">My Complaints</h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search my complaints"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
                placeholder="Search ID or address…"
                className="civic-input pl-9 text-sm min-h-[42px]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <select
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
                }
                className="civic-input text-sm min-h-[42px]"
              >
                <option value="">All Statuses</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) =>
                setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))
              }
              className="civic-input text-sm min-h-[42px]"
            >
              <option value="">All Categories</option>
              {SERVICE_MODULES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.key}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading your complaints…" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadComplaints} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints match your current filter"
            description="Use the Voice Assistant above or choose one of the six civic modules to submit a report."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {complaints.map((c) => (
              <ComplaintCard key={c.complaintId} complaint={c} />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              className="civic-btn-secondary text-sm"
            >
              Previous
            </button>
            <span className="text-sm font-semibold text-navy-800">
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
      </section>

      {/* Nearby Civic Issues Map */}
      <section aria-label="Nearby civic issues map" className="civic-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-navy-900">Nearby Civic Issues Map</h2>
            <p className="text-xs text-slate-600">
              Public summary pins only — personal phone numbers and home contact details are never shared.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-navy-800">
            <input
              type="checkbox"
              checked={includeDemoNearby}
              onChange={(e) => setIncludeDemoNearby(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-civic-teal"
            />
            <span>Include Demo Seed Pins</span>
          </label>
        </div>

        <CivicMap
          heightClass="h-80"
          markers={nearby.map((n) => ({
            id: n.complaintId,
            coordinates: n.coordinates,
            title: `${n.complaintId}: ${n.title}`,
            subtitle: n.addressText,
            badge: `${n.category} • ${n.status}${n.isDemo ? ' • DEMO' : ''}`,
            kind: 'complaint',
          }))}
        />
      </section>
    </div>
  );
}
