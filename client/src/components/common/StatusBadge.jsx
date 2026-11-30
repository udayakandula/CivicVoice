import { ALL_STATUSES, STATUS_COLORS } from '../../utils/constants.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  const classes = STATUS_COLORS[status] || 'bg-slate-100 text-slate-800 border-slate-300';
  const label = t.statuses?.[status] || status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}

const PRIORITY_CLASSES = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-sky-100 text-sky-800',
  High: 'bg-amber-100 text-amber-900',
  Critical: 'bg-rose-100 text-rose-900 font-bold',
};

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${
        PRIORITY_CLASSES[priority] || PRIORITY_CLASSES.Medium
      }`}
    >
      {priority || 'Medium'}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      title="Seeded fictional demo record — kept separate from real citizen complaints"
      className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900"
    >
      Demo Data
    </span>
  );
}

export function CategoryPill({ category }) {
  return (
    <span className="inline-flex items-center rounded-md bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800">
      {category}
    </span>
  );
}

export { ALL_STATUSES };
