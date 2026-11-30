import { Lock, MicOff, ShieldAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, SuccessBanner } from '../components/common/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { authService } from '../services/domainServices.js';

export function PrivacyPage() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setError('');
    try {
      const res = await authService.deleteAccount();
      setDoneMsg(res.message);
      await logout();
      setTimeout(() => navigate('/'), 1800);
    } catch (err) {
      setError(err.message || 'Unable to process deletion');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="civic-card space-y-4 p-6 sm:p-8">
        <h1 className="text-3xl font-extrabold text-navy-900">Privacy, Voice Consent & Data Rights</h1>
        <p className="text-base text-slate-700">
          CivicVoice is engineered with strict citizen privacy safeguards. We only collect information necessary to route and resolve civic complaints.
        </p>

        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 font-bold text-navy-900">
              <MicOff className="h-5 w-5 text-civic-teal" />
              <span>Voice & Raw Audio Policy</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Microphone access is requested only after your explicit consent. Raw audio buffers are never persisted to database or disk storage; only confirmed text summaries are stored when you choose to submit a complaint.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 font-bold text-navy-900">
              <Lock className="h-5 w-5 text-civic-teal" />
              <span>Public Map Privacy</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Public nearby maps only show civic issue category, status, and landmark/coordinates of the infrastructure problem. Citizen names, phone numbers, and emails are never exposed on public endpoints.
            </p>
          </div>
        </div>
      </div>

      {doneMsg && <SuccessBanner title="Account Data Removed" message={doneMsg} />}
      {error && <ErrorState message={error} />}

      {isAuthenticated && (
        <div className="civic-card border-rose-200 p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-rose-900">
            <ShieldAlert className="h-5 w-5" />
            <span>Delete Personal Account & Contact Data</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{user?.email}</strong>. Deactivating your account permanently scrubs your phone number, name, and email from active user records and signs you out.
          </p>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-800 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              <span>Request Account & Contact Data Deletion</span>
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-800"
              >
                {deleting ? 'Deleting…' : 'Confirm Permanent Deactivation'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="civic-btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
