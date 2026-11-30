import { AlertTriangle, ArrowLeft, CheckCircle2, Copy, ImagePlus, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CategoryPill,
  DemoBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/common/StatusBadge.jsx';
import {
  ErrorState,
  LoadingState,
  SuccessBanner,
} from '../../components/common/States.jsx';
import { CivicMap } from '../../components/map/CivicMap.jsx';
import {
  adminService,
  civicDataService,
  complaintService,
  uploadService,
} from '../../services/domainServices.js';
import { VALID_STATUS_TRANSITIONS } from '../../utils/constants.js';

export function AdminComplaintDetailPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Assignment form
  const [departmentId, setDepartmentId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [assignPriority, setAssignPriority] = useState('Medium');
  const [assignNote, setAssignNote] = useState('');

  // Status update form
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [duplicateOfId, setDuplicateOfId] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionEvidenceUrls, setResolutionEvidenceUrls] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [compRes, deptRes, staffRes, auditRes] = await Promise.all([
        complaintService.getById(id),
        civicDataService.getDepartments(),
        adminService.listStaff(),
        adminService.getAuditLogs({ targetId: id }),
      ]);
      const c = compRes.complaint;
      setComplaint(c);
      setDepartments(deptRes.departments || []);
      setStaffList(staffRes.staff || []);
      setAuditLogs(auditRes.logs || []);

      const matchedDept =
        c.department?._id ||
        deptRes.departments?.find((d) => d.supportedCategories?.includes(c.category))?._id ||
        deptRes.departments?.[0]?._id ||
        '';
      setDepartmentId(matchedDept);
      setStaffId(c.assignee?._id || '');
      setAssignPriority(c.priority || 'Medium');
      setResolutionNotes(c.resolutionNotes || '');
      setResolutionEvidenceUrls(c.resolutionEvidenceUrls || []);

      const allowed = VALID_STATUS_TRANSITIONS[c.status] || [];
      setNextStatus(allowed[0] || '');
    } catch (err) {
      setError(err.message || 'Unable to load complaint');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await adminService.assignComplaint(complaint.complaintId, {
        departmentId,
        staffId: staffId || null,
        priority: assignPriority,
        note: assignNote,
      });
      setAssignNote('');
      setSuccessMsg('Complaint assigned and citizen notified.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Assignment failed');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      await adminService.updateComplaint(complaint.complaintId, {
        status: nextStatus,
        note: statusNote,
        rejectionReason: nextStatus === 'Rejected' ? rejectionReason : undefined,
        duplicateOfId: nextStatus === 'Duplicate' ? duplicateOfId : undefined,
        resolutionNotes: resolutionNotes || undefined,
        resolutionEvidenceUrls,
      });
      setStatusNote('');
      setRejectionReason('');
      setSuccessMsg(`Complaint updated to ${nextStatus} and citizen notified.`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Status update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleEvidenceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadService.uploadImage(file);
      setResolutionEvidenceUrls((prev) => [...prev, res.url].slice(0, 3));
    } catch (err) {
      setError(err.message || 'Resolution evidence upload failed');
    }
  };

  if (loading) return <LoadingState message="Loading complaint record…" />;
  if (!complaint) return <ErrorState message={error || 'Complaint not found'} />;

  const allowedTransitions = VALID_STATUS_TRANSITIONS[complaint.status] || [];
  const filteredStaff = staffList.filter(
    (s) => !departmentId || s.department?._id === departmentId || s.department === departmentId
  );

  return (
    <div className="space-y-6">
      <Link
        to="/admin/complaints"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-civic-teal hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Complaints Queue</span>
      </Link>

      {successMsg && <SuccessBanner title={successMsg} />}
      {error && <ErrorState message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Evidence, AI Summary, Map, History */}
        <div className="space-y-6 lg:col-span-7">
          <div className="civic-card space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg font-extrabold">{complaint.complaintId}</span>
                  <CategoryPill category={complaint.category} />
                  <PriorityBadge priority={complaint.priority} />
                  {complaint.isDemo && <DemoBadge />}
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-navy-900">{complaint.title}</h2>
              </div>
              <StatusBadge status={complaint.status} />
            </div>

            <p className="text-sm leading-relaxed text-slate-700">{complaint.description}</p>

            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="font-bold text-slate-500 uppercase">Address / Landmark</span>
                <p className="mt-0.5 font-semibold text-navy-900">{complaint.addressText}</p>
              </div>
              <div>
                <span className="font-bold text-slate-500 uppercase">Language & Mode</span>
                <p className="mt-0.5 font-semibold text-navy-900">
                  {complaint.language} ({complaint.voiceMetadata?.inputMode || 'manual'})
                </p>
              </div>
            </div>

            {/* AI Summary Panel */}
            {complaint.aiSummary?.intent && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-xs">
                <p className="font-bold uppercase text-teal-900">
                  AI Extraction Summary ({complaint.aiSummary.provider})
                </p>
                <p className="mt-1 text-navy-900">
                  Intent: <strong>{complaint.aiSummary.intent}</strong>
                  {complaint.aiSummary.confidence !== null &&
                    ` • Confidence: ${Math.round(complaint.aiSummary.confidence * 100)}%`}
                </p>
                {complaint.aiSummary.summaryText && (
                  <p className="mt-1 text-slate-700">{complaint.aiSummary.summaryText}</p>
                )}
              </div>
            )}

            {/* Potential Duplicates */}
            {complaint.potentialDuplicates?.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  <span>Potential Nearby Duplicate Reports Flagged (Not Merged)</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {complaint.potentialDuplicates.map((dup) => (
                    <button
                      key={dup.complaintId}
                      type="button"
                      onClick={() => {
                        if (allowedTransitions.includes('Duplicate')) {
                          setNextStatus('Duplicate');
                          setDuplicateOfId(dup.complaintId);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1 font-bold hover:bg-amber-100"
                    >
                      <Copy className="h-3 w-3" />
                      <span>
                        {dup.complaintId} ({dup.distanceMeters}m away)
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {complaint.photoUrls?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                  Citizen Evidence Photos
                </p>
                <div className="flex flex-wrap gap-3">
                  {complaint.photoUrls.map((url) => (
                    <img
                      key={url}
                      src={url}
                      alt="Complaint evidence"
                      className="h-28 w-36 rounded-xl border border-slate-200 object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            {complaint.coordinates && (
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
            )}
          </div>

          {/* Status History + Immutable Audit Trail */}
          <div className="civic-card p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-navy-900">
              Status History & Audit Trail
            </h3>
            <ul className="space-y-3 border-l-2 border-civic-teal pl-4 text-sm">
              {(complaint.statusHistory || []).map((h, idx) => (
                <li key={idx}>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-xs text-slate-500">
                      {new Date(h.timestamp).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">
                    {h.note} <span className="text-slate-400">({h.changedByRole})</span>
                  </p>
                </li>
              ))}
            </ul>

            {auditLogs.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                  Immutable Audit Entries
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {auditLogs.map((log) => (
                    <li key={log._id} className="rounded bg-slate-50 px-3 py-1.5">
                      <strong>{log.action}</strong> by {log.actorName} ({log.actorRole}) &bull;{' '}
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Assign & Status Transition Controls */}
        <div className="space-y-6 lg:col-span-5">
          {/* Assign Department & Staff */}
          <form onSubmit={handleAssign} className="civic-card space-y-4 p-5">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
              <UserCheck className="h-5 w-5 text-civic-teal" />
              <span>Assign Department & Officer</span>
            </h3>

            <div>
              <label htmlFor="assign-dept" className="block text-sm font-semibold text-navy-800">
                Department *
              </label>
              <select
                id="assign-dept"
                required
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setStaffId('');
                }}
                className="civic-input mt-1 text-sm"
              >
                <option value="">Select department…</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-staff" className="block text-sm font-semibold text-navy-800">
                Field Staff Member
              </label>
              <select
                id="assign-staff"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="civic-input mt-1 text-sm"
              >
                <option value="">Unassigned (Department Queue)</option>
                {filteredStaff.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} — {s.roleTitle} ({s.employeeId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-prio" className="block text-sm font-semibold text-navy-800">
                Priority
              </label>
              <select
                id="assign-prio"
                value={assignPriority}
                onChange={(e) => setAssignPriority(e.target.value)}
                className="civic-input mt-1 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="assign-note" className="block text-sm font-semibold text-navy-800">
                Assignment Note
              </label>
              <input
                id="assign-note"
                type="text"
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                placeholder="Instructions for field team…"
                className="civic-input mt-1 text-sm"
              />
            </div>

            <button type="submit" disabled={saving || !departmentId} className="civic-btn-navy w-full text-sm">
              Save Assignment
            </button>
          </form>

          {/* Update Workflow Status */}
          <form onSubmit={handleStatusUpdate} className="civic-card space-y-4 p-5">
            <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
              <CheckCircle2 className="h-5 w-5 text-civic-teal" />
              <span>Update Status & Resolution</span>
            </h3>

            {allowedTransitions.length === 0 ? (
              <p className="text-sm text-slate-600">
                No further admin transitions available from status <strong>{complaint.status}</strong>.
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="next-status" className="block text-sm font-semibold text-navy-800">
                    Next Valid Status
                  </label>
                  <select
                    id="next-status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="civic-input mt-1 text-sm"
                  >
                    {allowedTransitions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {nextStatus === 'Rejected' && (
                  <div>
                    <label htmlFor="rej-reason" className="block text-sm font-semibold text-rose-800">
                      Rejection Reason *
                    </label>
                    <textarea
                      id="rej-reason"
                      required
                      minLength={5}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain why this complaint is rejected…"
                      className="civic-input mt-1 text-sm min-h-[76px]"
                    />
                  </div>
                )}

                {nextStatus === 'Duplicate' && (
                  <div>
                    <label htmlFor="dup-id" className="block text-sm font-semibold text-amber-900">
                      Original Complaint ID *
                    </label>
                    <input
                      id="dup-id"
                      type="text"
                      required
                      value={duplicateOfId}
                      onChange={(e) => setDuplicateOfId(e.target.value)}
                      placeholder="e.g. CV-2026-00001"
                      className="civic-input mt-1 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="status-note" className="block text-sm font-semibold text-navy-800">
                    Status Update Note
                  </label>
                  <input
                    id="status-note"
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Public update note visible to citizen…"
                    className="civic-input mt-1 text-sm"
                  />
                </div>

                {(nextStatus === 'Resolved' || nextStatus === 'Closed') && (
                  <div className="space-y-3 rounded-xl bg-emerald-50/60 p-3">
                    <div>
                      <label htmlFor="res-notes" className="block text-xs font-bold uppercase text-emerald-950">
                        Resolution Summary
                      </label>
                      <textarea
                        id="res-notes"
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        placeholder="Work completed & inspection details…"
                        className="civic-input mt-1 text-sm min-h-[72px]"
                      />
                    </div>
                    <label className="civic-btn-secondary cursor-pointer text-xs min-h-[38px]">
                      <ImagePlus className="h-4 w-4" />
                      <span>Attach Resolution Proof Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleEvidenceUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                )}

                <button type="submit" disabled={saving} className="civic-btn-primary w-full text-sm">
                  Update Status to {nextStatus}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
