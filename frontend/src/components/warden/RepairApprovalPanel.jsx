import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Paperclip,
  ShieldCheck,
  Star,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  CategoryBadge,
  CategoryIconTile,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import { getGenderForHostel, getPrioritySurface } from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/formatters';

export function RepairApprovalPanel({ onInspect }) {
  const { user } = useAuth();
  const { complaints, staff, approveRepair, rejectRepair } = useComplaints();
  const { showToast } = useToast();

  const [viewFilter, setViewFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected'
  const [notesById, setNotesById] = useState({});
  const [rejectOpenId, setRejectOpenId] = useState(null);
  const [rejectReasonById, setRejectReasonById] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  const buckets = useMemo(() => {
    const pending = complaints.filter((c) => c.status === 'resolved');
    const approved = complaints.filter((c) => c.status === 'verified');
    const rejected = complaints.filter(
      (c) =>
        c.status !== 'resolved' &&
        c.status !== 'verified' &&
        c.wardenApproval?.status === 'rejected'
    );
    return { pending, approved, rejected };
  }, [complaints]);

  const activeItems = buckets[viewFilter] || buckets.pending;

  const handleApprove = async (ticket) => {
    if (busyId) return;
    setErrorBanner('');
    setBusyId(ticket.id);
    try {
      await approveRepair({
        complaintId: ticket.id,
        note: notesById[ticket.id] || '',
        actorName: user?.name || 'Hostel Warden (Demo)',
      });
      showToast({
        title: `Approved repair ${ticket.id}`,
        description: `${ticket.hostelBlock} repair marked verified; student rating unlocked.`,
      });
      setNotesById((prev) => ({ ...prev, [ticket.id]: '' }));
    } catch (err) {
      setErrorBanner(err?.message || 'Unable to approve repair right now.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (event, ticket) => {
    event.preventDefault();
    if (busyId) return;
    setErrorBanner('');
    setBusyId(ticket.id);
    try {
      await rejectRepair({
        complaintId: ticket.id,
        reason: rejectReasonById[ticket.id] || '',
        actorName: user?.name || 'Hostel Warden (Demo)',
      });
      showToast({
        title: `Rejected repair ${ticket.id}`,
        description: 'Ticket returned to technician with required rework reason.',
        tone: 'warning',
      });
      setRejectOpenId(null);
      setRejectReasonById((prev) => ({ ...prev, [ticket.id]: '' }));
    } catch (err) {
      setErrorBanner(
        err?.message || 'Please provide a rejection reason (at least 5 characters).'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="cf-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-teal-200/70 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#0A1633] sm:text-lg">
              Repair Approval & Quality Sign-Off
            </h2>
            <DemoDataBadge />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Verify completed maintenance repairs before final closure and student rating, or
            reject with mandatory rework instructions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-teal-200 bg-[#F0FDFA] p-1">
          {[
            { id: 'pending', label: `Pending Approval (${buckets.pending.length})` },
            { id: 'approved', label: `Approved (${buckets.approved.length})` },
            { id: 'rejected', label: `Rejected (${buckets.rejected.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setViewFilter(tab.id);
                setErrorBanner('');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                viewFilter === tab.id
                  ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#0A1633]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900"
        >
          {errorBanner}
        </div>
      )}

      {activeItems.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={CheckCircle2}
            title={
              viewFilter === 'pending'
                ? 'No repairs pending Warden approval'
                : viewFilter === 'approved'
                  ? 'No approved repairs recorded yet'
                  : 'No rejected repairs currently in rework'
            }
            description={
              viewFilter === 'pending'
                ? 'All completed technician work orders have been inspected.'
                : 'Completed tickets reviewed by the Hostel Warden appear here.'
            }
          />
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {activeItems.map((ticket) => {
            const tech = staff.find((s) => s.id === ticket.assignedStaffId);
            const genderLabel =
              getGenderForHostel(ticket.hostelBlock) === 'boys' ? 'Boys' : 'Girls';
            const isBusy = busyId === ticket.id;
            const isRejectOpen = rejectOpenId === ticket.id;
            const attachmentCount = ticket.attachments?.length || 0;

            return (
              <article
                key={ticket.id}
                className={`rounded-3xl border p-4 sm:p-5 ${getPrioritySurface(
                  ticket.priority
                )}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <CategoryIconTile category={ticket.category} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-800">
                          {ticket.id}
                        </span>
                        <PriorityBadge priority={ticket.priority} />
                        <StatusBadge status={ticket.status} />
                        <CategoryBadge category={ticket.category} compact />
                        {ticket.isDemo && <DemoDataBadge label="Demo" />}
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold text-[#0A1633] sm:text-base">
                        {ticket.title}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        <span className="text-teal-900">
                          {ticket.hostelBlock} ({genderLabel})
                        </span>{' '}
                        · {ticket.roomNumber} · Tech: {tech?.name || 'Unassigned'} ·
                        Updated {formatDateTime(ticket.resolvedAt || ticket.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspect?.(ticket.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0A1633] transition hover:border-teal-500"
                  >
                    <Eye className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    Full Details & Photos
                    {attachmentCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] text-blue-800">
                        <Paperclip className="h-2.5 w-2.5" aria-hidden="true" />
                        {attachmentCount}
                      </span>
                    )}
                  </button>
                </div>

                {ticket.partsUsed?.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                      <Wrench className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                      Parts Used:
                    </span>
                    {ticket.partsUsed.map((part) => (
                      <span
                        key={part}
                        className="rounded-lg border border-blue-200 bg-white px-2 py-0.5 font-semibold text-[#0A1633]"
                      >
                        {part}
                      </span>
                    ))}
                  </div>
                )}

                {viewFilter === 'pending' && (
                  <div className="mt-4 rounded-2xl border border-amber-200/90 bg-white/90 p-3.5">
                    {!isRejectOpen ? (
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={notesById[ticket.id] || ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                          aria-label={`Inspection remark for ${ticket.id}`}
                          placeholder="Optional inspection remark before approving..."
                          className="cf-input flex-1 rounded-xl px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleApprove(ticket)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Approve Repair
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRejectOpenId(ticket.id);
                              setErrorBanner('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-800 transition hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={(e) => handleReject(e, ticket)} className="space-y-2.5">
                        <label
                          htmlFor={`panel-reject-${ticket.id}`}
                          className="block text-xs font-bold text-rose-950"
                        >
                          Rejection Reason (Required to return job for rework) *
                        </label>
                        <textarea
                          id={`panel-reject-${ticket.id}`}
                          rows={2}
                          required
                          minLength={5}
                          value={rejectReasonById[ticket.id] || ''}
                          onChange={(e) =>
                            setRejectReasonById((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                          placeholder="Specify exact defect or unfinished check requiring technician follow-up..."
                          className="cf-input w-full rounded-xl border-rose-300 px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800 disabled:opacity-60"
                          >
                            {isBusy && (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            Confirm Rejection
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRejectOpenId(null);
                              setErrorBanner('');
                            }}
                            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {viewFilter === 'approved' && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs">
                    <span className="font-bold text-emerald-950">
                      Approved by {ticket.wardenApproval?.reviewedBy || 'Hostel Warden'}
                    </span>
                    {ticket.rating ? (
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                        Student Rating: {ticket.rating}/5
                      </span>
                    ) : (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-teal-800">
                        Awaiting Student Rating
                      </span>
                    )}
                  </div>
                )}

                {viewFilter === 'rejected' && ticket.wardenApproval?.reason && (
                  <div className="mt-3 rounded-2xl border border-rose-300 bg-rose-50/90 px-3.5 py-2.5 text-xs">
                    <p className="flex items-center gap-1.5 font-bold text-rose-950">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                      Rework Reason: {ticket.wardenApproval.reason}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
