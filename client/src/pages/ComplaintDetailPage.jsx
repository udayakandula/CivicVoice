import { ArrowLeft, MapPin, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CategoryPill,
  DemoBadge,
  PriorityBadge,
  StatusBadge,
} from '../components/common/StatusBadge.jsx';
import {
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../components/common/States.jsx';
import { CivicMap } from '../components/map/CivicMap.jsx';
import { complaintService } from '../services/domainServices.js';

export function ComplaintDetailPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);
  const [reopenSuccess, setReopenSuccess] = useState('');

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getById(id);
      setComplaint(data.complaint);
    } catch (err) {
      setError(err.message || 'Unable to load complaint details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const handleReopen = async (e) => {
    e.preventDefault();
    setReopening(true);
    setError('');
    try {
      const data = await complaintService.reopen(complaint.complaintId, reopenReason);
      setComplaint(data.complaint);
      setReopenReason('');
      setReopenSuccess('Your complaint has been reopened for review.');
    } catch (err) {
      setError(err.message || 'Unable to reopen complaint');
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <LoadingState message="Loading complaint status history…" />
      </div>
    );
  }

  if (error && !complaint) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <ErrorState message={error} onRetry={loadComplaint} />
        <Link to="/dashboard" className="civic-btn-secondary inline-flex">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    );
  }

  if (!complaint) return null;

  const canReopen = ['Resolved', 'Closed', 'Rejected'].includes(complaint.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-civic-teal hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Citizen Dashboard</span>
      </Link>

      {reopenSuccess && <SuccessBanner title={reopenSuccess} />}
      {error && <ErrorState message={error} />}

      <div className="civic-card space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-lg font-extrabold text-navy-900">
                {complaint.complaintId}
              </span>
              <CategoryPill category={complaint.category} />
              <PriorityBadge priority={complaint.priority} />
              {complaint.isDemo && <DemoBadge />}
            </div>
            <h1 className="text-2xl font-extrabold text-navy-900">{complaint.title}</h1>
          </div>
          <StatusBadge status={complaint.status} />
        </div>

        <p className="text-base leading-relaxed text-slate-700">{complaint.description}</p>

        <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Location</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-navy-900">
              <MapPin className="h-4 w-4 text-civic-teal shrink-0" aria-hidden="true" />
              {complaint.addressText}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Assigned Department</dt>
            <dd className="mt-0.5 font-semibold text-navy-900">
              {complaint.department?.name || 'Pending Department Triage'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Assigned Officer</dt>
            <dd className="mt-0.5 font-semibold text-navy-900">
              {complaint.assignee
                ? `${complaint.assignee.name} (${complaint.assignee.roleTitle})`
                : 'Not yet assigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-slate-500">Submitted On</dt>
            <dd className="mt-0.5 font-semibold text-navy-900">
              {new Date(complaint.createdAt).toLocaleString('en-IN')}
            </dd>
          </div>
        </dl>

        {complaint.rejectionReason && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <p className="font-bold">Rejection Reason:</p>
            <p>{complaint.rejectionReason}</p>
          </div>
        )}

        {complaint.resolutionNotes && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <p className="font-bold">Resolution Notes:</p>
            <p>{complaint.resolutionNotes}</p>
          </div>
        )}

        {complaint.photoUrls?.length > 0 && (
          <div>
            <h2 className="mb-2 text-sm font-bold text-navy-900">Attached Photo Evidence</h2>
            <div className="flex flex-wrap gap-3">
              {complaint.photoUrls.map((url) => (
                <img
                  key={url}
                  src={url}
                  alt="Complaint photo"
                  className="h-32 w-40 rounded-xl border border-slate-200 object-cover"
                />
              ))}
            </div>
          </div>
        )}

        {complaint.coordinates && (
          <div>
            <h2 className="mb-2 text-sm font-bold text-navy-900">Location Map</h2>
            <CivicMap
              heightClass="h-56"
              center={[complaint.coordinates[1], complaint.coordinates[0]]}
              zoom={15}
              markers={[
                {
                  id: complaint.complaintId,
                  coordinates: complaint.coordinates,
                  title: complaint.complaintId,
                  subtitle: complaint.addressText,
                },
              ]}
            />
          </div>
        )}
      </div>

      {/* Status History Timeline */}
      <section className="civic-card p-6">
        <h2 className="mb-4 text-lg font-extrabold text-navy-900">Status History Timeline</h2>
        <ol className="space-y-4 border-l-2 border-civic-teal pl-5">
          {(complaint.statusHistory || []).map((entry, idx) => (
            <li key={idx} className="relative">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-civic-teal" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={entry.status} />
                <span className="text-xs text-slate-500">
                  {new Date(entry.timestamp).toLocaleString('en-IN')}
                </span>
              </div>
              {entry.note && <p className="mt-1 text-sm text-navy-800">{entry.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      {/* Citizen Reopen Section */}
      {canReopen && (
        <section className="civic-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
            <RotateCcw className="h-5 w-5 text-civic-teal" aria-hidden="true" />
            <span>Issue Still Unresolved? Request Review / Reopen</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Complaints can be reopened within 30 days of closure/resolution (up to 2 times).
          </p>
          <form onSubmit={handleReopen} className="mt-4 space-y-3">
            <label htmlFor="reopen-reason" className="block text-sm font-semibold text-navy-800">
              Reason for Reopening (minimum 10 characters) *
            </label>
            <textarea
              id="reopen-reason"
              required
              minLength={10}
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Explain why the repair or decision needs another inspection..."
              className="civic-input min-h-[84px]"
            />
            <button type="submit" disabled={reopening} className="civic-btn-navy">
              {reopening ? 'Reopening…' : 'Reopen Complaint'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
