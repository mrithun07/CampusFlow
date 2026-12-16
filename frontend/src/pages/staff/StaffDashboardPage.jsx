import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Loader2,
  Package,
  Paperclip,
  Phone,
  Play,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import {
  CategoryBadge,
  CategoryIconTile,
  DemoDataBadge,
  DutyStatusBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';
import {
  BOYS_HOSTELS,
  getGenderForHostel,
  getPrioritySurface,
  GIRLS_HOSTELS,
  PRIORITY_CONFIG,
  STAFF_DUTY_STATUS,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { formatDateTime, formatRelativeAge, getSlaStatus } from '../../utils/formatters';

function getProgressPercent(status) {
  switch (status) {
    case 'assigned':
      return 30;
    case 'in_progress':
      return 65;
    case 'awaiting_parts':
      return 75;
    case 'resolved':
    case 'verified':
      return 100;
    default:
      return 15;
  }
}

const MODAL_META_BY_STATUS = {
  in_progress: {
    titlePrefix: 'Update Work Progress',
    partsLabel: 'Materials Consumed / Checked (Optional)',
    noteLabel: 'Field Progress Update *',
    notePlaceholder: 'Describe diagnostic findings, repair milestone, or next step...',
    submitLabel: 'Save Progress Update',
    submitClass: 'bg-blue-700 hover:bg-blue-800',
    toastTitle: 'Work progress logged',
    toastDesc: 'Updated timeline with field technician notes.',
  },
  awaiting_parts: {
    titlePrefix: 'Parts Required Hold',
    partsLabel: 'Required Spare Parts / Store Indent *',
    noteLabel: 'Spare Part Justification & ETA Notes *',
    notePlaceholder: 'Specify missing parts, spec/rating needed, and estimated procurement window...',
    submitLabel: 'Confirm Parts Required',
    submitClass: 'bg-orange-600 hover:bg-orange-700',
    toastTitle: 'Parts hold recorded',
    toastDesc: 'Ticket flagged Awaiting Parts for store & warden visibility.',
  },
  resolved: {
    titlePrefix: 'Mark Work Order Resolved',
    partsLabel: 'Parts Replaced / Consumables Used (Optional)',
    noteLabel: 'Completion Summary & Safety Check Notes *',
    notePlaceholder: 'Describe repair completed, safety test passed, and handover state...',
    submitLabel: 'Confirm Resolved',
    submitClass: 'bg-emerald-600 hover:bg-emerald-700',
    toastTitle: 'Work order completed',
    toastDesc: 'Queued for Hostel Warden repair approval.',
  },
};

export function StaffDashboardPage() {
  const { user } = useAuth();
  const {
    complaints,
    staff,
    staffStatsById,
    updateComplaintStatus,
    updateStaffDutyStatus,
  } = useComplaints();
  const { showToast } = useToast();

  const defaultStaffId =
    staff.find((s) => s.id === user?.id)?.id || staff[0]?.id || 'stf-el-01';
  const [activeStaffId, setActiveStaffId] = useState(defaultStaffId);
  const [queueFilter, setQueueFilter] = useState('active'); // 'active' | 'parts' | 'completed'
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [blockFilter, setBlockFilter] = useState('all');
  const [inspectId, setInspectId] = useState(null);

  const [updateTarget, setUpdateTarget] = useState(null);
  const [targetNextStatus, setTargetNextStatus] = useState('resolved');
  const [workNote, setWorkNote] = useState('');
  const [partsUsed, setPartsUsed] = useState('');
  const [modalError, setModalError] = useState('');
  const [updatingJob, setUpdatingJob] = useState(false);
  const [updatingDuty, setUpdatingDuty] = useState(false);
  const [liveNow, setLiveNow] = useState(() => new Date());

  // Tick SLA countdown every 30s for live tickets
  useEffect(() => {
    const timer = window.setInterval(() => setLiveNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const technician = staff.find((s) => s.id === activeStaffId) || staff[0];
  const techMetrics = staffStatsById[technician?.id] || {
    activeCount: 0,
    completedCount: 0,
  };

  const myAssigned = useMemo(() => {
    const priorityRank = { emergency: 0, high: 1, medium: 2, low: 3 };
    return complaints
      .filter((c) => c.assignedStaffId === technician?.id)
      .sort((a, b) => (priorityRank[a.priority] ?? 4) - (priorityRank[b.priority] ?? 4));
  }, [complaints, technician]);

  const activeJobs = myAssigned.filter(
    (c) => !['resolved', 'verified'].includes(c.status)
  );
  const awaitingPartsJobs = myAssigned.filter((c) => c.status === 'awaiting_parts');
  const inProgressCount = activeJobs.filter((c) => c.status === 'in_progress').length;
  const completedJobs = myAssigned.filter((c) =>
    ['resolved', 'verified'].includes(c.status)
  );

  const visibleJobs = useMemo(() => {
    const base =
      queueFilter === 'active'
        ? activeJobs
        : queueFilter === 'parts'
          ? awaitingPartsJobs
          : completedJobs;

    return base.filter((job) => {
      if (priorityFilter !== 'all' && job.priority !== priorityFilter) return false;
      if (blockFilter !== 'all' && job.hostelBlock !== blockFilter) return false;
      return true;
    });
  }, [
    queueFilter,
    activeJobs,
    awaitingPartsJobs,
    completedJobs,
    priorityFilter,
    blockFilter,
  ]);

  const openStatusModal = (complaint, nextStatus) => {
    setUpdateTarget(complaint);
    setTargetNextStatus(nextStatus);
    setWorkNote('');
    setPartsUsed('');
    setModalError('');
  };

  const handleDutyChange = async (nextDuty) => {
    if (!technician || updatingDuty) return;
    setUpdatingDuty(true);
    try {
      await updateStaffDutyStatus(technician.id, nextDuty.id);
      showToast({
        title: `Availability: ${nextDuty.label}`,
        description: `${technician.name} marked as ${nextDuty.label} (${nextDuty.attendanceLabel}).`,
        tone: 'info',
      });
    } finally {
      setUpdatingDuty(false);
    }
  };

  const handleQuickStart = (complaint) => {
    updateComplaintStatus({
      complaintId: complaint.id,
      status: 'in_progress',
      note: `${technician?.name} started on-site maintenance work at ${complaint.hostelBlock} (${complaint.roomNumber}).`,
      actorName: technician?.name,
    });
    showToast({
      title: `Work started · ${complaint.id}`,
      description: `${complaint.hostelBlock} · ${complaint.roomNumber} moved to In Progress.`,
    });
  };

  const handleConfirmWorkUpdate = async (event) => {
    event.preventDefault();
    if (!updateTarget || updatingJob) return;

    if (workNote.trim().length < 6) {
      setModalError('Please enter field notes of at least 6 characters.');
      return;
    }
    if (targetNextStatus === 'awaiting_parts' && partsUsed.trim().length < 2) {
      setModalError('Please specify the required spare part or component name.');
      return;
    }

    setModalError('');
    setUpdatingJob(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 140));
      updateComplaintStatus({
        complaintId: updateTarget.id,
        status: targetNextStatus,
        note: workNote,
        partsUsed,
        actorName: technician?.name,
      });

      const meta = MODAL_META_BY_STATUS[targetNextStatus] || MODAL_META_BY_STATUS.resolved;
      showToast({
        title:
          targetNextStatus === 'resolved'
            ? `Work Order ${updateTarget.id} Resolved`
            : `${meta.toastTitle} · ${updateTarget.id}`,
        description: meta.toastDesc,
      });
      setUpdateTarget(null);
    } catch (err) {
      setModalError(err?.message || 'Unable to update work order right now.');
    } finally {
      setUpdatingJob(false);
    }
  };

  const modalMeta =
    MODAL_META_BY_STATUS[targetNextStatus] || MODAL_META_BY_STATUS.resolved;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* CENTER WORKSPACE */}
      <div className="space-y-5 xl:col-span-8">
        {/* Elevated Technician Profile & Availability Section */}
        <section className="cf-card overflow-hidden rounded-3xl border-teal-300/80 shadow-lg shadow-blue-900/10">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-blue-800 via-sky-600 to-teal-500 px-5 py-3 text-white">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-100" aria-hidden="true" />
              <span className="text-xs font-extrabold tracking-wide uppercase">
                Campus Maintenance Desk · Boys (5) & Girls (7) Hostels
              </span>
            </div>
            {technician?.isDemo && (
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                Simulated Profile (Demo)
              </span>
            )}
          </div>

          <div className="bg-gradient-to-br from-white via-[#F4F9FF] to-[#F0FDFA] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 via-sky-600 to-teal-500 text-lg font-extrabold text-white shadow-md shadow-teal-600/25 ring-2 ring-white">
                  {technician?.initials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-[#0A1633]">
                      {technician?.name}
                    </h2>
                    <DutyStatusBadge dutyStatus={technician?.dutyStatus} showAttendance />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1E293B]">
                    {technician?.roleTitle} ·{' '}
                    <span className="font-mono text-teal-800">{technician?.code}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {technician?.specialties.map((spec) => (
                      <CategoryBadge key={spec} category={spec} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 lg:items-end">
                <div className="flex flex-wrap items-center gap-1 rounded-full border border-teal-300 bg-white p-1 shadow-2xs">
                  {updatingDuty && (
                    <Loader2
                      className="ml-1.5 h-3.5 w-3.5 animate-spin text-blue-700"
                      aria-hidden="true"
                    />
                  )}
                  {['on_duty', 'on_site', 'break'].map((dutyId) => {
                    const st = STAFF_DUTY_STATUS[dutyId];
                    return (
                      <button
                        key={st.id}
                        type="button"
                        disabled={updatingDuty}
                        onClick={() => handleDutyChange(st)}
                        className={`rounded-full px-3.5 py-1 text-[11px] font-bold transition ${
                          technician?.dutyStatus === st.id
                            ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-xs'
                            : 'text-slate-700 hover:text-[#0A1633]'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="staff-view-switch" className="font-bold text-slate-700">
                    Technician View:
                  </label>
                  <select
                    id="staff-view-switch"
                    value={activeStaffId}
                    onChange={(e) => setActiveStaffId(e.target.value)}
                    className="cf-input rounded-full px-3 py-1 text-xs font-bold"
                  >
                    {staff.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({staffStatsById[m.id]?.activeCount || 0} active)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Embedded Micro-Metrics Row */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-teal-200/70 pt-4 sm:gap-3">
              <div className="rounded-2xl border border-blue-200 bg-white/95 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  <span className="sm:hidden">Queue</span>
                  <span className="hidden sm:inline">Assigned Queue</span>
                </p>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-blue-800 tabular-nums sm:text-xl">
                  {activeJobs.length}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-300 bg-amber-50/80 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                <p className="text-[10px] font-bold tracking-wider text-amber-900 uppercase">
                  In Progress
                </p>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-amber-800 tabular-nums sm:text-xl">
                  {inProgressCount}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                <p className="text-[10px] font-bold tracking-wider text-emerald-900 uppercase">
                  <span className="sm:hidden">Avg Speed</span>
                  <span className="hidden sm:inline">Avg Speed (Demo)</span>
                </p>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-emerald-800 tabular-nums sm:text-xl">
                  {technician?.avgResolutionHours || 4.1}h
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Queue Tabs + Block/Priority Filters */}
        <section className="cf-card flex flex-col gap-3 rounded-3xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'active', label: `Assigned Jobs (${activeJobs.length})` },
                { id: 'parts', label: `Awaiting Parts (${awaitingPartsJobs.length})` },
                { id: 'completed', label: `Work History & Completed (${completedJobs.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueFilter(tab.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    queueFilter === tab.id
                      ? 'border-teal-700 bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-sm'
                      : 'border-blue-200 bg-white text-[#0A1633] hover:border-teal-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter jobs by Woxsen hostel block"
                value={blockFilter}
                onChange={(e) => setBlockFilter(e.target.value)}
                className="cf-input rounded-full px-3 py-1.5 text-xs font-bold"
              >
                <option value="all">All Hostels (12)</option>
                <optgroup label="Boys Hostels (5)">
                  {BOYS_HOSTELS.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Girls Hostels (7)">
                  {GIRLS_HOSTELS.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
              </select>

              <select
                aria-label="Filter jobs by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="cf-input rounded-full px-3 py-1.5 text-xs font-bold"
              >
                <option value="all">All Priorities</option>
                {Object.values(PRIORITY_CONFIG).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Work Order Cards */}
        {visibleJobs.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No work orders in this view"
            description="Switch tabs above, clear filters, or select another technician trade profile."
          />
        ) : (
          <div className="space-y-4">
            {visibleJobs.map((job) => {
              const sla = getSlaStatus(
                job.slaDueAt,
                job.status,
                job.isDemo ? undefined : liveNow
              );
              const isClosed = ['resolved', 'verified'].includes(job.status);
              const progressPct = getProgressPercent(job.status);
              const hostelGender =
                getGenderForHostel(job.hostelBlock) === 'boys' ? 'Boys' : 'Girls';

              return (
                <article
                  key={job.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setInspectId(job.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectId(job.id);
                    }
                  }}
                  aria-label={`Open work order ${job.id} timeline and details`}
                  className={`cf-card-interactive cursor-pointer rounded-3xl border p-4 shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:p-5 ${getPrioritySurface(
                    job.priority
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <CategoryIconTile category={job.category} size="sm" />
                      <span className="font-mono text-xs font-bold text-blue-800">
                        {job.id}
                      </span>
                      <PriorityBadge priority={job.priority} />
                      <StatusBadge status={job.status} />
                      {job.isDemo && <DemoDataBadge />}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        sla.tone === 'red'
                          ? 'border-rose-300 bg-rose-100 text-rose-900'
                          : sla.tone === 'amber'
                            ? 'border-amber-300 bg-amber-100 text-amber-900'
                            : sla.tone === 'emerald'
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                              : 'border-blue-200 bg-white text-slate-700'
                      }`}
                    >
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      SLA: {sla.countdownLabel || sla.label}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-[#0A1633]">
                    {job.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#1E293B]">
                    {job.description}
                  </p>

                  {job.wardenApproval?.status === 'rejected' && job.wardenApproval?.reason && (
                    <div className="mt-3 rounded-2xl border border-rose-300 bg-rose-50/95 p-3 text-xs">
                      <p className="flex items-center gap-1.5 font-extrabold text-rose-950">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                        Warden Rework Requested ({job.wardenApproval.reviewedBy || 'Warden'}):
                      </p>
                      <p className="mt-0.5 text-rose-900">{job.wardenApproval.reason}</p>
                    </div>
                  )}

                  {isClosed && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/85 px-3.5 py-2 text-xs">
                      <span className="font-bold text-emerald-950">
                        {job.status === 'verified'
                          ? `Approved by ${job.wardenApproval?.reviewedBy || 'Hostel Warden'}`
                          : 'Repair Completed · Pending Warden Approval'}
                      </span>
                      {job.rating ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                            aria-hidden="true"
                          />
                          Resident Rated {job.rating}/5
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] font-semibold text-emerald-800">
                          Finished {formatDateTime(job.resolvedAt || job.updatedAt)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 rounded-2xl border border-blue-200/80 bg-white/90 p-3.5 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase">
                          Hostel & Room
                        </p>
                        <p className="font-extrabold text-[#0A1633]">
                          {job.hostelBlock} ({hostelGender}) · {job.roomNumber}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarClock
                        className="h-4 w-4 shrink-0 text-teal-700"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase">
                          Visit Slot
                        </p>
                        <p className="font-bold text-teal-900">{job.preferredSlot}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase">
                          Resident Record
                        </p>
                        <p className="font-bold text-[#0A1633]">
                          {job.studentName} · {job.studentPhone}
                        </p>
                      </div>
                    </div>
                  </div>

                  {(job.partsUsed?.length > 0 || job.attachments?.length > 0) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                      {job.partsUsed?.map((part) => (
                        <span
                          key={part}
                          className="rounded-lg border border-blue-200 bg-white px-2.5 py-0.5 font-semibold text-[#0A1633]"
                        >
                          {part}
                        </span>
                      ))}
                      {job.attachments?.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-bold text-teal-900">
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          {job.attachments.length} photo(s) attached
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700">Work Progress</span>
                      <span className="font-mono font-extrabold text-teal-800">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isClosed
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-500'
                            : job.priority === 'emergency'
                              ? 'bg-gradient-to-r from-rose-600 to-amber-500'
                              : job.priority === 'high'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                                : 'bg-gradient-to-r from-blue-700 via-sky-500 to-teal-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5">
                    <span className="font-mono text-[11px] font-semibold text-slate-600">
                      Updated {formatRelativeAge(job.updatedAt)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectId(job.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0A1633] transition hover:border-teal-500"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        Details & Timeline
                      </button>

                      {!isClosed &&
                        (job.status === 'assigned' || job.status === 'submitted') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickStart(job);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-200"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Start Work
                          </button>
                        )}

                      {!isClosed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openStatusModal(job, 'in_progress');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-blue-300 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-950 transition hover:bg-blue-100"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Update Progress
                        </button>
                      )}

                      {!isClosed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openStatusModal(job, 'awaiting_parts');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-100 px-3.5 py-1.5 text-xs font-bold text-orange-950 transition hover:bg-orange-200"
                        >
                          <Package className="h-3.5 w-3.5" aria-hidden="true" />
                          Parts Required
                        </button>
                      )}

                      {!isClosed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openStatusModal(job, 'resolved');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN */}
      <aside className="space-y-5 xl:col-span-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-700 via-teal-600 to-blue-700 p-5 text-white shadow-lg shadow-teal-700/25">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-teal-100 uppercase">
                Monthly Output (Demo)
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold">
                {(technician?.resolvedThisMonth || 0) + techMetrics.completedCount} Fixed
              </p>
              <p className="mt-1 text-xs text-teal-100">
                Avg Turnaround: {technician?.avgResolutionHours || 4.1}h · SLA{' '}
                {technician?.slaCompliance || 94}%
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-amber-300 bg-white/15 font-mono text-sm font-extrabold">
              ★ {technician?.rating}
            </div>
          </div>
        </div>

        <section className="cf-surface-teal rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
              <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Assigned Visit Queue
            </h3>
            <DemoDataBadge />
          </div>
          {activeJobs.length === 0 ? (
            <p className="rounded-2xl bg-white/90 p-3 text-xs text-slate-600">
              No active jobs currently queued for {technician?.name}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {activeJobs.slice(0, 4).map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setInspectId(job.id)}
                  className="flex w-full items-start gap-3 rounded-2xl border border-teal-200 bg-white/95 p-3 text-left transition hover:border-blue-500"
                >
                  <span className="shrink-0 rounded-full bg-gradient-to-r from-blue-700 to-teal-600 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    {job.hostelBlock}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#0A1633]">
                      {job.title}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                      {job.roomNumber} · {job.preferredSlot}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="cf-surface-emerald rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
              <Wrench className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Work History & Completed
            </h3>
            <button
              type="button"
              onClick={() => setQueueFilter('completed')}
              className="text-xs font-bold text-emerald-900 hover:underline"
            >
              View all ({completedJobs.length})
            </button>
          </div>
          {completedJobs.length === 0 ? (
            <p className="rounded-2xl bg-white/90 p-3 text-xs text-slate-600">
              Completed jobs will appear here once resolved.
            </p>
          ) : (
            <div className="space-y-2.5">
              {completedJobs.slice(0, 3).map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setInspectId(job.id)}
                  className="w-full rounded-2xl border border-emerald-300 bg-white/90 p-3 text-left transition hover:border-emerald-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-emerald-900">
                      {job.id}
                    </span>
                    <StatusBadge status={job.status} />
                  </div>
                  <p className="mt-1 truncate text-xs font-bold text-[#0A1633]">
                    {job.title}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-emerald-900">
                    {job.hostelBlock} · {job.roomNumber}
                    {job.rating ? ` · ★ ${job.rating}/5` : ''}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </aside>

      <ModalDialog
        open={Boolean(updateTarget)}
        onClose={() => {
          setUpdateTarget(null);
          setModalError('');
        }}
        title={`${modalMeta.titlePrefix} · ${updateTarget?.id || ''}`}
        subtitle={`${updateTarget?.hostelBlock || ''} · ${updateTarget?.roomNumber || ''}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleConfirmWorkUpdate} className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-900"
            >
              {modalError}
            </div>
          )}

          <div>
            <label
              htmlFor="staff-parts"
              className="mb-1.5 block text-xs font-bold text-[#0A1633]"
            >
              {modalMeta.partsLabel}
            </label>
            <input
              id="staff-parts"
              type="text"
              required={targetNextStatus === 'awaiting_parts'}
              value={partsUsed}
              onChange={(e) => setPartsUsed(e.target.value)}
              placeholder="e.g., 1x 16A Modular Switch, Teflon Tape"
              className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="staff-work-note"
              className="mb-1.5 block text-xs font-bold text-[#0A1633]"
            >
              {modalMeta.noteLabel}
            </label>
            <textarea
              id="staff-work-note"
              rows={3}
              required
              minLength={6}
              value={workNote}
              onChange={(e) => setWorkNote(e.target.value)}
              placeholder={modalMeta.notePlaceholder}
              className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={updatingJob}
              onClick={() => setUpdateTarget(null)}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingJob}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white transition disabled:opacity-60 ${modalMeta.submitClass}`}
            >
              {updatingJob && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {modalMeta.submitLabel}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ComplaintDetailModal
        complaintId={inspectId}
        open={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
      />
    </div>
  );
}
