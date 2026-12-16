export function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeAge(iso, referenceNow = new Date('2026-12-16T12:06:00+05:30')) {
  if (!iso) return '—';
  const then = new Date(iso);
  const diffMs = referenceNow.getTime() - then.getTime();
  const absMins = Math.max(0, Math.floor(Math.abs(diffMs) / 60000));

  if (absMins < 60) return `${absMins}m ago`;
  const absHrs = Math.floor(absMins / 60);
  if (absHrs < 24) return `${absHrs}h ago`;
  const absDays = Math.floor(absHrs / 24);
  return `${absDays}d ago`;
}

export function getSlaStatus(
  slaDueAt,
  status,
  referenceNow = new Date('2026-12-16T12:06:00+05:30')
) {
  if (status === 'resolved' || status === 'verified') {
    return {
      label: 'SLA Met',
      countdownLabel: status === 'verified' ? 'Approved & Closed' : 'Awaiting Approval',
      tone: 'emerald',
      overdue: false,
    };
  }
  if (!slaDueAt) {
    return {
      label: 'Standard',
      countdownLabel: 'Standard SLA',
      tone: 'slate',
      overdue: false,
    };
  }
  const due = new Date(slaDueAt);
  const diffMinsTotal = Math.round((due.getTime() - referenceNow.getTime()) / 60000);
  const diffHours = diffMinsTotal / 60;

  if (diffMinsTotal < 0) {
    const absMins = Math.abs(diffMinsTotal);
    const hrs = Math.floor(absMins / 60);
    const mins = absMins % 60;
    const label = hrs > 0 ? `Overdue ${hrs}h` : `Overdue ${mins}m`;
    const countdownLabel =
      hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m overdue` : `${mins}m overdue`;
    return { label, countdownLabel, tone: 'red', overdue: true };
  }

  const hrs = Math.floor(diffMinsTotal / 60);
  const mins = diffMinsTotal % 60;
  const formattedLeft =
    hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m left` : `${Math.max(1, mins)}m left`;

  if (diffHours <= 2.5) {
    const compact =
      mins >= 60 || hrs >= 1
        ? `${Math.round(diffHours * 10) / 10}h left`
        : `${Math.max(1, mins)}m left`;
    return {
      label: compact,
      countdownLabel: formattedLeft,
      tone: 'amber',
      overdue: false,
      urgent: true,
    };
  }
  return {
    label: `${Math.round(diffHours)}h left`,
    countdownLabel: formattedLeft,
    tone: 'slate',
    overdue: false,
  };
}

export function exportCsvReport(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
