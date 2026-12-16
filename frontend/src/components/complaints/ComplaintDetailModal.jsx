import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Paperclip,
  Phone,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ModalDialog } from '../ui/ModalDialog';
import {
  CategoryBadge,
  DemoDataBadge,
  DutyStatusBadge,
  PriorityBadge,
  StatusBadge,
} from '../ui/StatusBadge';
import { TimelineStepper } from '../ui/TimelineStepper';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { formatDateTime, getSlaStatus } from '../../utils/formatters';
import { ROLES } from '../../data/constants';

function normalizeAttachment(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    return { name: item, url: '', sizeLabel: '' };
  }
  return {
    name: item.name || 'Attachment',
    url: item.url || item.previewUrl || '',
    sizeLabel: item.sizeLabel || '',
  };
}

export function ComplaintDetailModal({
  complaintId,
  open,
  onClose,
  onRequestAssign,
}) {
  const { user } = useAuth();
  const {
    complaints,
    staff,
    addComplaintComment,
    verifyResolution,
    updateComplaintStatus,
    approveRepair,
    rejectRepair,
  } = useComplaints();
  const { showToast } = useToast();

  const [commentText, setCommentText] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const [approvalNote, setApprovalNote] = useState('');
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [expandedPhoto, setExpandedPhoto] = useState(null);

  const complaint = complaints.find((item) => item.id === complaintId);
  if (!complaint) return null;

  const assignedMember = staff.find((s) => s.id === complaint.assignedStaffId);
  const sla = getSlaStatus(complaint.slaDueAt, complaint.status);

  const normalizedAttachments = (complaint.attachments || [])
    .map(normalizeAttachment)
    .filter(Boolean);

  const isWarden = user?.role === ROLES.WARDEN;
  const isOwnerStudent =
    user?.role === ROLES.STUDENT && complaint.studentId === user.id;

  const canWardenReview = isWarden && complaint.status === 'resolved';
  const awaitingWardenApprovalStudent =
    isOwnerStudent && complaint.status === 'resolved';
  const canStudentRate =
    isOwnerStudent && complaint.status === 'verified' && !complaint.rating;

  const handleAddComment = (event) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    addComplaintComment({
      complaintId: complaint.id,
      note: commentText,
      actorName: user?.name || 'Resident',
    });
    setCommentText('');
    showToast({
      title: 'Update posted',
      description: `Added progress note to ${complaint.id}.`,
    });
  };

  const handleApproveRepair = async () => {
    setActionError('');
    setActionLoading(true);
    try {
      await approveRepair({
        complaintId: complaint.id,
        note: approvalNote,
        actorName: user?.name || 'Hostel Warden (Demo)',
      });
      setApprovalNote('');
      setRejectMode(false);
      showToast({
        title: `Approved repair ${complaint.id}`,
        description: 'Complaint verified and student rating unlocked.',
      });
    } catch (err) {
      setActionError(err?.message || 'Unable to approve repair right now.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRepair = async (event) => {
    event.preventDefault();
    setActionError('');
    setActionLoading(true);
    try {
      await rejectRepair({
        complaintId: complaint.id,
        reason: rejectionReason,
        actorName: user?.name || 'Hostel Warden (Demo)',
      });
      setRejectionReason('');
      setRejectMode(false);
      showToast({
        title: `Rejected repair ${complaint.id}`,
        description: 'Returned to maintenance technician with rejection notes.',
        tone: 'warning',
      });
    } catch (err) {
      setActionError(err?.message || 'Please enter a rejection reason (at least 5 chars).');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyRating = async (event) => {
    event.preventDefault();
    setActionError('');
    setActionLoading(true);
    try {
      await verifyResolution({
        complaintId: complaint.id,
        rating,
        feedback,
        actorName: user?.name,
      });
      setFeedback('');
      showToast({
        title: 'Rating submitted',
        description: `Thank you! Rated ${complaint.id} (${rating}/5).`,
      });
    } catch (err) {
      setActionError(err?.message || 'Unable to save rating right now.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setRejectMode(false);
        setActionError('');
        setExpandedPhoto(null);
        onClose();
      }}
      title={complaint.title}
      subtitle={`Ticket ${complaint.id} · Raised ${formatDateTime(complaint.createdAt)}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-800">
            {complaint.id}
          </span>
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
          <CategoryBadge category={complaint.category} />
          {complaint.isDemo && <DemoDataBadge />}
          <span
            className={`ml-auto rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold ${
              sla.tone === 'red'
                ? 'border-rose-300 bg-rose-100 text-rose-900'
                : sla.tone === 'amber'
                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                  : sla.tone === 'emerald'
                    ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                    : 'border-slate-300 bg-slate-100 text-slate-800'
            }`}
          >
            SLA: {sla.label}
          </span>
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900"
          >
            {actionError}
          </div>
        )}

        {complaint.wardenApproval?.status === 'rejected' && complaint.wardenApproval?.reason && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50/90 p-4 text-xs">
            <p className="flex items-center gap-1.5 font-extrabold text-rose-950">
              <AlertTriangle className="h-4 w-4 text-rose-700" aria-hidden="true" />
              Warden Rejection Notice ({complaint.wardenApproval.reviewedBy || 'Warden'})
            </p>
            <p className="mt-1 leading-relaxed text-rose-900">
              {complaint.wardenApproval.reason}
            </p>
          </div>
        )}

        <div className="cf-surface-blue rounded-2xl p-4">
          <h3 className="text-xs font-extrabold tracking-wider text-slate-600 uppercase">
            Issue Description & Uploaded Photos
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#1E293B]">
            {complaint.description}
          </p>

          {normalizedAttachments.length > 0 && (
            <div className="mt-3 space-y-3 border-t border-blue-200/70 pt-3">
              <div className="flex flex-wrap gap-2.5">
                {normalizedAttachments.map((file, index) =>
                  file.url ? (
                    <button
                      key={`${file.name}-${index}`}
                      type="button"
                      onClick={() =>
                        setExpandedPhoto(expandedPhoto === file.url ? null : file.url)
                      }
                      className="group overflow-hidden rounded-xl border border-blue-200 bg-white p-1.5 text-left transition hover:border-teal-500"
                    >
                      <img
                        src={file.url}
                        alt={file.name}
                        className="h-20 w-28 rounded-lg object-cover transition group-hover:scale-[1.02]"
                      />
                      <span className="mt-1 block max-w-[112px] truncate text-[10px] font-bold text-slate-700">
                        {file.name}
                      </span>
                    </button>
                  ) : (
                    <span
                      key={`${file.name}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      {file.name}
                    </span>
                  )
                )}
              </div>

              {expandedPhoto && (
                <div className="overflow-hidden rounded-2xl border border-teal-300 bg-white p-2">
                  <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-bold text-slate-700">
                    <span>Uploaded Photo Preview</span>
                    <button
                      type="button"
                      onClick={() => setExpandedPhoto(null)}
                      className="text-blue-700 hover:underline"
                    >
                      Minimize
                    </button>
                  </div>
                  <img
                    src={expandedPhoto}
                    alt="Enlarged complaint attachment"
                    className="max-h-72 w-full rounded-xl object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-blue-200 bg-[#F4F9FF] p-4">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-slate-600 uppercase">
              <Building2 className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              Location & Resident
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Hostel Block</dt>
                <dd className="font-bold text-[#0A1633]">{complaint.hostelBlock}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Room / Area</dt>
                <dd className="font-mono font-bold text-blue-800">
                  {complaint.roomNumber} ({complaint.floor})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Reported By</dt>
                <dd className="font-semibold text-[#1E293B]">
                  {complaint.studentName} · {complaint.studentCode}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Preferred Visit</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-[#1E293B]">
                  <CalendarClock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  {complaint.preferredSlot}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-[#F0FDFA] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-teal-900 uppercase">
                <UserCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                Assigned Technician
              </h3>
              {isWarden && onRequestAssign && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestAssign(complaint);
                  }}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  {assignedMember ? 'Reassign' : 'Assign Now'}
                </button>
              )}
            </div>

            {assignedMember ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-xs font-bold text-white">
                      {assignedMember.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0A1633]">
                        {assignedMember.name}
                      </p>
                      <p className="text-xs text-slate-600">{assignedMember.roleTitle}</p>
                    </div>
                  </div>
                  <DutyStatusBadge dutyStatus={assignedMember.dutyStatus} />
                </div>
                <div className="flex items-center justify-between border-t border-teal-200/70 pt-2 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Phone className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                    {assignedMember.phone}
                  </span>
                  <span className="font-mono font-bold text-amber-700">
                    ★ {assignedMember.rating}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-col items-start gap-2 text-xs text-slate-700">
                <p>No technician assigned yet. Pending Warden dispatch.</p>
                {isWarden && onRequestAssign && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestAssign(complaint);
                    }}
                    className="cf-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-bold"
                  >
                    Assign Technician
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {complaint.partsUsed?.length > 0 && (
          <div className="rounded-2xl border border-blue-200 bg-[#F8FBFF] p-4">
            <h3 className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-slate-600 uppercase">
              <Wrench className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              Materials & Parts Logged
            </h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {complaint.partsUsed.map((part) => (
                <li
                  key={part}
                  className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0A1633]"
                >
                  {part}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* WARDEN REPAIR APPROVAL WORKFLOW */}
        {canWardenReview && (
          <div className="cf-surface-amber rounded-2xl border border-amber-300 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                <ShieldCheck className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Repair Completed — Pending Warden Approval
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                Resolved {formatDateTime(complaint.resolvedAt || complaint.updatedAt)}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-950">
              Review the technician’s completion notes and logged materials. Approving marks
              the ticket verified and unlocks student rating; rejecting returns it for rework.
            </p>

            {!rejectMode ? (
              <div className="mt-3 space-y-2.5">
                <input
                  type="text"
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  aria-label="Optional warden approval note"
                  placeholder="Optional inspection remark (e.g., checked voltage reading)..."
                  className="cf-input w-full rounded-xl px-3.5 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleApproveRepair}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Approve Repair
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setRejectMode(true);
                      setActionError('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-800 transition hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject Repair
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRejectRepair} className="mt-3 space-y-2.5">
                <label
                  htmlFor={`reject-reason-${complaint.id}`}
                  className="block text-xs font-bold text-rose-950"
                >
                  Required Rejection Reason *
                </label>
                <textarea
                  id={`reject-reason-${complaint.id}`}
                  rows={2}
                  required
                  minLength={5}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why repair quality is incomplete or needs rework..."
                  className="cf-input w-full rounded-xl border-rose-300 px-3.5 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800 disabled:opacity-60"
                  >
                    {actionLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    Submit Rejection & Return for Rework
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setRejectMode(false);
                      setActionError('');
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

        {/* STUDENT VIEW WHEN RESOLVED BUT NOT YET WARDEN APPROVED */}
        {awaitingWardenApprovalStudent && (
          <div className="cf-surface-teal rounded-2xl p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-[#0A1633]">
                Technician Completed Repair · Pending Warden Approval
              </p>
              <button
                type="button"
                onClick={() => {
                  updateComplaintStatus({
                    complaintId: complaint.id,
                    status: 'in_progress',
                    note: 'Resident reported issue still persists during review.',
                    actorName: user?.name,
                  });
                  showToast({
                    title: 'Ticket reopened',
                    description: `${complaint.id} returned to In Progress.`,
                    tone: 'info',
                  });
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1 font-bold text-slate-700 hover:bg-slate-50"
              >
                Report Incomplete / Reopen
              </button>
            </div>
            <p className="mt-1 text-slate-700">
              Once the Hostel Warden approves this repair verification, you will be able to
              submit your star rating and feedback here.
            </p>
          </div>
        )}

        {/* STUDENT RATING AFTER WARDEN VERIFICATION */}
        {canStudentRate && (
          <form onSubmit={handleVerifyRating} className="cf-surface-emerald rounded-2xl p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Verified by Hostel Warden — Provide Your Repair Rating
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-emerald-900">Quality Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className={`rounded-lg p-1.5 transition ${
                    star <= rating ? 'text-amber-500 hover:bg-amber-100' : 'text-slate-300'
                  }`}
                >
                  <Star
                    className="h-4 w-4"
                    fill={star <= rating ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Optional feedback on repair quality..."
                className="cf-input flex-1 rounded-xl px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={actionLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {actionLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                Submit Rating
              </button>
            </div>
          </form>
        )}

        {complaint.status === 'verified' && complaint.rating && (
          <div className="cf-surface-emerald flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 text-xs">
            <div>
              <p className="font-extrabold text-emerald-950">
                Warden Approved · Student Rating Recorded ({complaint.rating}/5 ★)
              </p>
              {complaint.studentFeedback && (
                <p className="mt-0.5 text-emerald-900">“{complaint.studentFeedback}”</p>
              )}
            </div>
            {complaint.wardenApproval?.reviewedBy && (
              <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-emerald-900">
                Approved by {complaint.wardenApproval.reviewedBy}
              </span>
            )}
          </div>
        )}

        <div>
          <h3 className="mb-3 text-xs font-extrabold tracking-wider text-slate-600 uppercase">
            Live Progress & Audit Trail
          </h3>
          <TimelineStepper status={complaint.status} timeline={complaint.timeline} />
        </div>

        <form onSubmit={handleAddComment} className="border-t border-slate-200 pt-4">
          <label
            htmlFor={`note-${complaint.id}`}
            className="mb-1.5 block text-xs font-bold text-[#0A1633]"
          >
            Add Follow-Up Note
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`note-${complaint.id}`}
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Post an update, room availability note, or instruction..."
              className="cf-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="cf-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              Post Note
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
