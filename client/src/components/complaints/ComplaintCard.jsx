import { Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CategoryPill,
  DemoBadge,
  PriorityBadge,
  StatusBadge,
} from '../common/StatusBadge.jsx';

export function ComplaintCard({ complaint, linkPrefix = '/complaints' }) {
  return (
    <article className="civic-card flex flex-col justify-between gap-3 p-4 transition hover:border-civic-teal">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold text-navy-900">
            {complaint.complaintId}
          </span>
          <CategoryPill category={complaint.category} />
          <PriorityBadge priority={complaint.priority} />
          {complaint.isDemo && <DemoBadge />}
        </div>
        <StatusBadge status={complaint.status} />
      </div>

      <div>
        <h3 className="text-base font-bold text-navy-900">
          <Link
            to={`${linkPrefix}/${complaint.complaintId}`}
            className="hover:text-civic-teal hover:underline"
          >
            {complaint.title}
          </Link>
        </h3>
        {complaint.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{complaint.description}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-civic-teal" aria-hidden="true" />
          {complaint.addressText}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          {new Date(complaint.createdAt).toLocaleDateString('en-IN')}
        </span>
      </div>
    </article>
  );
}
