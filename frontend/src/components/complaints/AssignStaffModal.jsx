import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ModalDialog } from '../ui/ModalDialog';
import {
  CategoryBadge,
  DemoDataBadge,
  DutyStatusBadge,
  PriorityBadge,
} from '../ui/StatusBadge';
import {
  getGenderForHostel,
  isStaffAvailable,
  PRIORITY_CONFIG,
  STAFF_DUTY_STATUS,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';

export function AssignStaffModal({ complaint, open, onClose }) {
  const { user } = useAuth();
  const { staff, staffWorkload, staffStatsById, assignComplaint } = useComplaints();
  const { showToast } = useToast();

  const [selectedStaffId, setSelectedStaffId] = useState(
    () => complaint?.assignedStaffId || ''
  );
  const [priority, setPriority] = useState(() => complaint?.priority || 'medium');
  const [wardenNote, setWardenNote] = useState('');
  const [confirmingUnavailable, setConfirmingUnavailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Rank by trade specialty, availability, then active workload
  const rankedStaff = useMemo(() => {
    if (!complaint) return staff;
    return [...staff].sort((a, b) => {
      const aSpec = a.specialties.includes(complaint.category) ? 1 : 0;
      const bSpec = b.specialties.includes(complaint.category) ? 1 : 0;
      if (aSpec !== bSpec) return bSpec - aSpec;

      const aAvail = isStaffAvailable(a.dutyStatus) ? 1 : 0;
      const bAvail = isStaffAvailable(b.dutyStatus) ? 1 : 0;
      if (aAvail !== bAvail) return bAvail - aAvail;

      return (staffWorkload[a.id] || 0) - (staffWorkload[b.id] || 0);
    });
  }, [complaint, staff, staffWorkload]);

  if (!complaint) return null;

  const effectiveStaffId = selectedStaffId || rankedStaff[0]?.id || '';
  const chosenMember = staff.find((s) => s.id === effectiveStaffId);
  const chosenUnavailable = chosenMember
    ? !isStaffAvailable(chosenMember.dutyStatus)
    : false;
  const hostelGender = getGenderForHostel(complaint.hostelBlock);

  const performDispatch = async (confirmUnavailable = false) => {
    if (!effectiveStaffId || submitting) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      await assignComplaint({
        complaintId: complaint.id,
        staffId: effectiveStaffId,
        priority,
        wardenNote,
        actorName: user?.name || 'Hostel Warden (Demo)',
        confirmUnavailable,
      });

      showToast({
        title: complaint.assignedStaffId
          ? `Reassigned ${complaint.id}`
          : 'Technician dispatched',
        description: `${complaint.id} (${complaint.hostelBlock}) assigned to ${chosenMember?.name}.`,
      });
      setWardenNote('');
      setConfirmingUnavailable(false);
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to assign technician right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!chosenMember) return;

    if (chosenUnavailable && !confirmingUnavailable) {
      setConfirmingUnavailable(true);
      return;
    }

    performDispatch(chosenUnavailable);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`${complaint.assignedStaffId ? 'Reassign' : 'Assign'} Technician · ${complaint.id}`}
      subtitle={`${complaint.hostelBlock} (${hostelGender === 'boys' ? 'Boys' : 'Girls'} Hostel) · ${complaint.roomNumber}`}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="cf-surface-blue rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={complaint.category} />
            <PriorityBadge priority={complaint.priority} />
            <span className="rounded-full border border-teal-300 bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-950">
              {complaint.hostelBlock}
            </span>
            {complaint.isDemo && <DemoDataBadge />}
          </div>
          <p className="mt-2 text-sm font-bold text-[#0A1633]">{complaint.title}</p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900"
          >
            {errorMsg}
          </div>
        )}

        <div>
          <label
            htmlFor="assign-priority"
            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
          >
            Priority & SLA Target
          </label>
          <select
            id="assign-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm font-bold"
          >
            {Object.values(PRIORITY_CONFIG).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} — {item.slaHours}h SLA window
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="mb-2 block text-xs font-bold tracking-wider text-slate-600 uppercase">
            Select Technician (Availability, Trade Match & Workload)
          </span>
          <div className="space-y-2.5">
            {rankedStaff.map((member) => {
              const memberStats = staffStatsById[member.id] || {
                activeCount: 0,
                completedCount: 0,
              };
              const isSpecMatch = member.specialties.includes(complaint.category);
              const isSelected = effectiveStaffId === member.id;
              const available = isStaffAvailable(member.dutyStatus);
              const dutyMeta =
                STAFF_DUTY_STATUS[member.dutyStatus] || STAFF_DUTY_STATUS.on_duty;

              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedStaffId(member.id);
                    setConfirmingUnavailable(false);
                    setErrorMsg('');
                  }}
                  className={`flex w-full flex-col gap-3 rounded-2xl border p-3.5 text-left transition sm:flex-row sm:items-center sm:justify-between ${
                    isSelected
                      ? !available
                        ? 'border-amber-500 bg-amber-50/85 ring-2 ring-amber-400/35'
                        : 'border-teal-600 bg-teal-50/85 ring-2 ring-teal-500/25'
                      : !available
                        ? 'border-rose-200/80 bg-rose-50/35 hover:border-amber-400'
                        : 'border-slate-200 bg-white hover:border-blue-400'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-xs font-bold text-white">
                      {member.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-[#0A1633]">
                          {member.name}
                        </span>
                        {isSpecMatch && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-950">
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            Trade Match
                          </span>
                        )}
                        {!available && (
                          <span className="rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-900">
                            {dutyMeta.attendanceLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {member.roleTitle} · Campus-Wide Dispatch
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-xs font-bold text-[#0A1633] tabular-nums">
                        {memberStats.activeCount} active · {memberStats.completedCount} done
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Avg {member.avgResolutionHours}h · {member.slaCompliance || 92}% SLA
                      </p>
                    </div>
                    <DutyStatusBadge dutyStatus={member.dutyStatus} />
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="warden-dispatch-note"
            className="mb-1.5 block text-xs font-bold tracking-wider text-slate-600 uppercase"
          >
            Dispatch Note for Technician
          </label>
          <textarea
            id="warden-dispatch-note"
            rows={2}
            value={wardenNote}
            onChange={(e) => setWardenNote(e.target.value)}
            placeholder="Optional instructions (e.g., coordinate with hostel desk for access)..."
            className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>

        {confirmingUnavailable && chosenUnavailable && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 shadow-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="flex-1">
                <p className="text-xs font-extrabold text-amber-950">
                  Unavailable Technician Confirmation Required
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  <strong>{chosenMember?.name}</strong> is currently marked as{' '}
                  <strong>
                    {STAFF_DUTY_STATUS[chosenMember?.dutyStatus]?.label} (
                    {STAFF_DUTY_STATUS[chosenMember?.dutyStatus]?.attendanceLabel})
                  </strong>
                  . Dispatching may delay SLA turnaround unless an override is authorized.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    autoFocus
                    onClick={() => setConfirmingUnavailable(false)}
                    className="rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0A1633] hover:bg-amber-100"
                  >
                    Choose Another Technician
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => performDispatch(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800 disabled:opacity-60"
                  >
                    {submitting && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    Confirm Override & Assign
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="cf-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            )}
            {chosenUnavailable && !confirmingUnavailable
              ? 'Review Availability & Assign'
              : 'Confirm Assignment'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
