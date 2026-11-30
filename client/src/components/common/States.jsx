import { AlertCircle, CheckCircle2, Inbox, Loader2, WifiOff } from 'lucide-react';

export function LoadingState({ message = 'Loading civic data…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-center"
    >
      <Loader2 className="h-8 w-8 animate-spin text-civic-teal" aria-hidden="true" />
      <p className="text-base font-medium text-navy-700">{message}</p>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="rounded-full bg-navy-50 p-3 text-navy-700">
        <Inbox className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-navy-900">{title}</h3>
      {description && <p className="max-w-md text-sm text-slate-600">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry = null }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-700" aria-hidden="true" />
        <div>
          <p className="font-bold">{title}</p>
          <p className="text-sm text-rose-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="civic-btn-secondary text-sm">
          Try Again
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ title, message, action = null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
        <div>
          <p className="font-bold">{title}</p>
          {message && <p className="text-sm text-emerald-900">{message}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function OfflineBanner({ online }) {
  if (online) return null;
  return (
    <div
      role="alert"
      className="flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
    >
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      <span>
        You appear to be offline. Voice recognition and live submissions require an active server connection.
      </span>
    </div>
  );
}
