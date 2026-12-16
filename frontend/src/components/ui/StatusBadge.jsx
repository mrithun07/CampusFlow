import {
  Zap,
  Droplets,
  Wifi,
  Hammer,
  Wind,
  Sparkles,
  AlertTriangle,
  Flame,
  ArrowUp,
  Minus,
} from 'lucide-react';
import {
  ANNOUNCEMENT_PRIORITIES,
  getCategoryMeta,
  getPriorityMeta,
  getStatusMeta,
  STAFF_DUTY_STATUS,
} from '../../data/constants';

const CATEGORY_ICONS = {
  electrical: Zap,
  plumbing: Droplets,
  network: Wifi,
  carpentry: Hammer,
  hvac: Wind,
  housekeeping: Sparkles,
};

const PRIORITY_ICONS = {
  emergency: Flame,
  high: AlertTriangle,
  medium: ArrowUp,
  low: Minus,
};

export function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = getPriorityMeta(priority);
  const Icon = PRIORITY_ICONS[meta.id] || Minus;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${meta.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function CategoryBadge({ category, compact = false }) {
  const meta = getCategoryMeta(category);
  const Icon = CATEGORY_ICONS[meta.id] || Zap;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${meta.accent}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function CategoryIconTile({ category, size = 'md' }) {
  const meta = getCategoryMeta(category);
  const Icon = CATEGORY_ICONS[meta.id] || Zap;
  const dims = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-10 w-10 rounded-xl';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center shadow-sm ${dims} ${meta.iconTile}`}
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5'} aria-hidden="true" />
    </span>
  );
}

export function DutyStatusBadge({ dutyStatus, showAttendance = false }) {
  const meta = STAFF_DUTY_STATUS[dutyStatus] || STAFF_DUTY_STATUS.on_duty;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {showAttendance ? `${meta.label} · ${meta.attendanceLabel}` : meta.label}
    </span>
  );
}

export function AnnouncementPriorityBadge({ priority }) {
  const meta = ANNOUNCEMENT_PRIORITIES[priority] || ANNOUNCEMENT_PRIORITIES.medium;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function DemoDataBadge({ label = 'Demo Data' }) {
  return (
    <span className="inline-flex items-center rounded-full border border-teal-300/80 bg-teal-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-teal-900 uppercase">
      {label}
    </span>
  );
}
