import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  CategoryBadge,
  DemoDataBadge,
  DutyStatusBadge,
  PriorityBadge,
  StatusBadge,
} from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import {
  isStaffAvailable,
  MAINTENANCE_CATEGORIES,
  STAFF_DUTY_STATUS,
} from '../../data/constants';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';

export function StaffMonitoringPanel({ onInspectComplaint }) {
  const { staff, staffStatsById, updateStaffDutyStatus } = useComplaints();
  const { showToast } = useToast();

  const [techFilter, setTechFilter] = useState('all');
  const [specFilter, setSpecFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [expandedStaffId, setExpandedStaffId] = useState(null);
  const [updatingStaffId, setUpdatingStaffId] = useState(null);

  const summary = useMemo(() => {
    const availableCount = staff.filter((m) => isStaffAvailable(m.dutyStatus)).length;
    const avgResolution =
      staff.length > 0
        ? (
            staff.reduce((sum, m) => sum + (m.avgResolutionHours || 0), 0) /
            staff.length
          ).toFixed(1)
        : '0.0';
    return {
      total: staff.length,
      available: availableCount,
      unavailable: staff.length - availableCount,
      avgResolution,
    };
  }, [staff]);

  const filteredStaff = useMemo(() => {
    return staff.filter((member) => {
      if (techFilter !== 'all' && member.id !== techFilter) return false;
      if (specFilter !== 'all' && !member.specialties.includes(specFilter)) {
        return false;
      }
      if (availabilityFilter === 'available' && !isStaffAvailable(member.dutyStatus)) {
        return false;
      }
      if (availabilityFilter === 'unavailable' && isStaffAvailable(member.dutyStatus)) {
        return false;
      }
      return true;
    });
  }, [staff, techFilter, specFilter, availabilityFilter]);

  const handleStatusChange = async (member, nextDuty) => {
    if (updatingStaffId) return;
    setUpdatingStaffId(member.id);
    try {
      await updateStaffDutyStatus(member.id, nextDuty);
      const label = STAFF_DUTY_STATUS[nextDuty]?.label || nextDuty;
      showToast({
        title: `${member.name} · ${label}`,
        description: `Attendance & availability status updated (${STAFF_DUTY_STATUS[nextDuty]?.attendanceLabel}).`,
        tone: 'info',
      });
    } finally {
      setUpdatingStaffId(null);
    }
  };

  return (
    <section className="space-y-5">
      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="cf-surface-blue rounded-2xl p-4">
          <p className="text-[11px] font-bold text-blue-950">Total Staff (Demo)</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0A1633] tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="cf-surface-emerald rounded-2xl p-4">
          <p className="text-[11px] font-bold text-emerald-950">Present & Available</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-900 tabular-nums">
            {summary.available}
          </p>
        </div>
        <div className="cf-surface-amber rounded-2xl p-4">
          <p className="text-[11px] font-bold text-amber-950">On Break / Off Duty</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-amber-900 tabular-nums">
            {summary.unavailable}
          </p>
        </div>
        <div className="cf-surface-teal rounded-2xl p-4">
          <p className="text-[11px] font-bold text-teal-950">Avg Team Turnaround</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-teal-900 tabular-nums">
            {summary.avgResolution}h
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-blue-700" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-[#0A1633]">
            Maintenance Staff Attendance & Performance Monitor
          </h2>
          <DemoDataBadge />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by technician"
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="cf-input rounded-full px-3.5 py-2 text-xs font-bold"
          >
            <option value="all">All Technicians ({staff.length})</option>
            {staff.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by trade specialization"
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            className="cf-input rounded-full px-3.5 py-2 text-xs font-bold"
          >
            <option value="all">All Specializations</option>
            {MAINTENANCE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="cf-input rounded-full px-3.5 py-2 text-xs font-bold"
          >
            <option value="all">All Attendance States</option>
            <option value="available">Available / Present</option>
            <option value="unavailable">Unavailable (Break / Off Duty)</option>
          </select>
        </div>
      </div>

      {filteredStaff.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No technicians match selected filters"
          description="Try clearing the technician, specialization, or availability filter."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredStaff.map((member) => {
            const metrics = staffStatsById[member.id] || {
              activeCount: 0,
              completedCount: 0,
              totalCompletedMetric: member.resolvedThisMonth || 0,
              activeItems: [],
              completedItems: [],
            };
            const maxCap = member.maxConcurrentJobs || 4;
            const loadPct = Math.min(
              100,
              Math.round((metrics.activeCount / maxCap) * 100)
            );
            const isExpanded = expandedStaffId === member.id;
            const isUpdating = updatingStaffId === member.id;

            return (
              <article
                key={member.id}
                className="cf-card rounded-3xl p-5 transition hover:border-teal-400"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-teal-500 text-sm font-extrabold text-white shadow-sm">
                      {member.initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#0A1633] sm:text-base">
                          {member.name}
                        </h3>
                        <span className="font-mono text-[11px] font-bold text-teal-800">
                          {member.code}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-600">
                        {member.roleTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-blue-800">
                        {member.shiftLabel || 'Scheduled Campus Shift (Demo)'}
                      </p>
                    </div>
                  </div>

                  <DutyStatusBadge dutyStatus={member.dutyStatus} showAttendance />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {member.specialties.map((spec) => (
                    <CategoryBadge key={spec} category={spec} compact />
                  ))}
                </div>

                {/* Attendance Status Switcher */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/75 bg-[#F8FBFF] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    {isUpdating && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" aria-hidden="true" />
                    )}
                    Update Attendance:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {Object.values(STAFF_DUTY_STATUS).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(member, st.id)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                          member.dutyStatus === st.id
                            ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-blue-400'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Workload & Performance Telemetry */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="cf-surface-amber rounded-2xl p-3">
                    <p className="text-[10px] font-bold text-amber-950 uppercase">
                      Active Jobs
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold text-[#0A1633] tabular-nums">
                      {metrics.activeCount}
                    </p>
                  </div>
                  <div className="cf-surface-emerald rounded-2xl p-3">
                    <p className="text-[10px] font-bold text-emerald-950 uppercase">
                      Completed
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold text-emerald-900 tabular-nums">
                      {metrics.completedCount}{' '}
                      <span className="text-[10px] font-bold text-emerald-800">
                        ({metrics.totalCompletedMetric} mo)
                      </span>
                    </p>
                  </div>
                  <div className="cf-surface-blue rounded-2xl p-3">
                    <p className="text-[10px] font-bold text-blue-950 uppercase">
                      Avg Time · ★
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-blue-900 tabular-nums sm:text-base">
                      {member.avgResolutionHours}h · ★{member.rating}
                    </p>
                  </div>
                </div>

                {/* Workload capacity bar */}
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-600">
                    <span>Current Queue Workload ({metrics.activeCount}/{maxCap} slots)</span>
                    <span className="inline-flex items-center gap-1 text-teal-800">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {member.slaCompliance || 92}% SLA Score (Demo)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all ${
                        loadPct >= 80
                          ? 'bg-gradient-to-r from-rose-600 to-amber-500'
                          : 'bg-gradient-to-r from-blue-700 via-sky-500 to-teal-500'
                      }`}
                      style={{ width: `${Math.max(8, loadPct)}%` }}
                    />
                  </div>
                </div>

                {/* Expand Assigned & Completed Jobs */}
                <div className="mt-4 border-t border-teal-200/70 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedStaffId(isExpanded ? null : member.id)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {isExpanded
                      ? 'Hide Assigned & Completed Tickets'
                      : `Inspect Jobs (${metrics.activeCount} active, ${metrics.completedCount} done)`}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-2">
                      {[...metrics.activeItems, ...metrics.completedItems].length === 0 ? (
                        <p className="text-xs text-slate-600">
                          No tickets assigned to this technician in the current queue.
                        </p>
                      ) : (
                        [...metrics.activeItems, ...metrics.completedItems].map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => onInspectComplaint?.(job.id)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2 text-left text-xs transition hover:border-teal-500"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono font-bold text-blue-800">
                                  {job.id}
                                </span>
                                <PriorityBadge priority={job.priority} />
                                <StatusBadge status={job.status} />
                              </div>
                              <p className="mt-0.5 truncate font-bold text-[#0A1633]">
                                {job.title}
                              </p>
                              <p className="text-[11px] text-slate-600">
                                {job.hostelBlock} · {job.roomNumber}
                              </p>
                            </div>
                            {['resolved', 'verified'].includes(job.status) ? (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-emerald-700"
                                aria-hidden="true"
                              />
                            ) : (
                              <Clock
                                className="h-4 w-4 shrink-0 text-amber-600"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
