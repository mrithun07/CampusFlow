import { useState, useCallback, useMemo } from 'react';
import { ComplaintContext } from './ComplaintContextDef';
import {
  buildAnnouncement,
  buildNewComplaint,
  IS_API_ENABLED,
  loadAnnouncements,
  loadComplaints,
  loadStaff,
  persistAction,
  persistAnnouncements,
  persistComplaints,
  persistStaff,
  resetAllDemoData,
} from '../services/campusFlowService';
import {
  isStaffAvailable,
  PRIORITY_CONFIG,
  STAFF_DUTY_STATUS,
} from '../data/constants';

export function ComplaintProvider({ children }) {
  const [complaints, setComplaints] = useState(() => loadComplaints());
  const [staff, setStaff] = useState(() => loadStaff());
  const [announcements, setAnnouncements] = useState(() => loadAnnouncements());

  const updateComplaints = useCallback((updater) => {
    setComplaints((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      persistComplaints(next);
      return next;
    });
  }, []);

  const updateAnnouncementsList = useCallback((updater) => {
    setAnnouncements((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      persistAnnouncements(next);
      return next;
    });
  }, []);

  const createComplaint = useCallback(
    (payload, user) => {
      let createdTicket = null;
      updateComplaints((prev) => {
        createdTicket = buildNewComplaint(payload, user, prev);
        return [createdTicket, ...prev];
      });
      if (IS_API_ENABLED && createdTicket) {
        persistAction({
          endpoint: '/complaints',
          method: 'post',
          body: createdTicket,
        }).catch(() => {});
      }
      return createdTicket;
    },
    [updateComplaints]
  );

  const assignComplaint = useCallback(
    async ({
      complaintId,
      staffId,
      priority,
      wardenNote,
      actorName,
      confirmUnavailable = false,
    }) => {
      const targetStaff = staff.find((s) => s.id === staffId);
      if (!targetStaff) {
        throw new Error('Selected technician was not found.');
      }
      if (!isStaffAvailable(targetStaff.dutyStatus) && !confirmUnavailable) {
        throw new Error(
          `${targetStaff.name} is currently ${STAFF_DUTY_STATUS[targetStaff.dutyStatus]?.label || 'unavailable'}. Please confirm assignment override.`
        );
      }

      const nowIso = new Date().toISOString();
      return persistAction({
        endpoint: `/complaints/${complaintId}/assign`,
        method: 'post',
        body: { staffId, priority, wardenNote, confirmUnavailable },
        onLocalCommit: () => {
          updateComplaints((prev) =>
            prev.map((item) => {
              if (item.id !== complaintId) return item;
              const nextPriority = priority || item.priority;
              const slaHours = (PRIORITY_CONFIG[nextPriority] || PRIORITY_CONFIG.medium).slaHours;
              const nextSlaDue = new Date(
                new Date(item.createdAt).getTime() + slaHours * 60 * 60 * 1000
              ).toISOString();

              const nextStatus =
                item.status === 'submitted' || !item.assignedStaffId ? 'assigned' : item.status;

              const availabilityNote = !isStaffAvailable(targetStaff.dutyStatus)
                ? ' [Override confirmed for unavailable technician]'
                : '';

              const event = {
                id: `tl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
                status: nextStatus,
                label: item.assignedStaffId
                  ? `Reassigned to ${targetStaff.name}`
                  : `Assigned to ${targetStaff.name}`,
                note:
                  (wardenNote?.trim() ||
                    `Dispatched to ${targetStaff.name} (${nextPriority.toUpperCase()} priority).`) +
                  availabilityNote,
                actor: actorName || 'Warden Desk',
                timestamp: nowIso,
              };

              return {
                ...item,
                assignedStaffId: staffId,
                priority: nextPriority,
                slaDueAt: nextSlaDue,
                status: nextStatus,
                updatedAt: nowIso,
                timeline: [...item.timeline, event],
              };
            })
          );
        },
      });
    },
    [staff, updateComplaints]
  );

  const updateComplaintStatus = useCallback(
    ({ complaintId, status, note, partsUsed, actorName }) => {
      const nowIso = new Date().toISOString();
      const labelMap = {
        submitted: 'Reopened for Triage',
        assigned: 'Work Order Acknowledged',
        in_progress: 'Work In Progress',
        awaiting_parts: 'Awaiting Spare Parts',
        resolved: 'Completed · Pending Warden Approval',
        verified: 'Verified & Approved',
      };

      updateComplaints((prev) =>
        prev.map((item) => {
          if (item.id !== complaintId) return item;
          const mergedParts = partsUsed?.trim()
            ? Array.from(new Set([...(item.partsUsed || []), partsUsed.trim()]))
            : item.partsUsed || [];

          const eventLabel =
            item.status === 'in_progress' && status === 'in_progress'
              ? 'Work Progress Update'
              : labelMap[status] || 'Status Updated';

          const event = {
            id: `tl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
            status,
            label: eventLabel,
            note: note?.trim() || `Ticket moved to ${labelMap[status] || status}.`,
            actor: actorName || 'CampusFlow System',
            timestamp: nowIso,
          };

          const nextApproval =
            status === 'resolved'
              ? {
                  status: 'pending',
                  reason: '',
                  note: '',
                  reviewedBy: '',
                  reviewedAt: null,
                }
              : item.wardenApproval;

          return {
            ...item,
            status,
            updatedAt: nowIso,
            resolvedAt: status === 'resolved' ? nowIso : item.resolvedAt,
            wardenApproval: nextApproval,
            partsUsed: mergedParts,
            timeline: [...item.timeline, event],
          };
        })
      );
    },
    [updateComplaints]
  );

  const approveRepair = useCallback(
    async ({ complaintId, note, actorName }) => {
      const nowIso = new Date().toISOString();
      const reviewer = actorName || 'Hostel Warden (Demo)';

      return persistAction({
        endpoint: `/complaints/${complaintId}/approve`,
        method: 'post',
        body: { note },
        onLocalCommit: () => {
          updateComplaints((prev) =>
            prev.map((item) => {
              if (item.id !== complaintId) return item;
              const event = {
                id: `tl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
                status: 'verified',
                label: 'Repair Approved by Warden',
                note:
                  note?.trim() ||
                  'Quality inspection approved by Warden. Resident can now rate the repair.',
                actor: reviewer,
                timestamp: nowIso,
              };
              return {
                ...item,
                status: 'verified',
                updatedAt: nowIso,
                resolvedAt: item.resolvedAt || nowIso,
                wardenApproval: {
                  status: 'approved',
                  reason: '',
                  note: note?.trim() || 'Repair quality verified by Warden.',
                  reviewedBy: reviewer,
                  reviewedAt: nowIso,
                },
                timeline: [...item.timeline, event],
              };
            })
          );
        },
      });
    },
    [updateComplaints]
  );

  const rejectRepair = useCallback(
    async ({ complaintId, reason, actorName }) => {
      const cleanReason = (reason || '').trim();
      if (cleanReason.length < 5) {
        throw new Error('Please enter a rejection reason (at least 5 characters) for rework.');
      }

      const nowIso = new Date().toISOString();
      const reviewer = actorName || 'Hostel Warden (Demo)';

      return persistAction({
        endpoint: `/complaints/${complaintId}/reject`,
        method: 'post',
        body: { reason: cleanReason },
        onLocalCommit: () => {
          updateComplaints((prev) =>
            prev.map((item) => {
              if (item.id !== complaintId) return item;
              const event = {
                id: `tl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
                status: 'in_progress',
                label: 'Repair Rejected · Rework Required',
                note: `Warden rejected completion: ${cleanReason}`,
                actor: reviewer,
                timestamp: nowIso,
              };
              return {
                ...item,
                status: 'in_progress',
                updatedAt: nowIso,
                resolvedAt: null,
                wardenApproval: {
                  status: 'rejected',
                  reason: cleanReason,
                  note: '',
                  reviewedBy: reviewer,
                  reviewedAt: nowIso,
                },
                timeline: [...item.timeline, event],
              };
            })
          );
        },
      });
    },
    [updateComplaints]
  );

  const addComplaintComment = useCallback(
    ({ complaintId, note, actorName }) => {
      if (!note?.trim()) return;
      const nowIso = new Date().toISOString();

      updateComplaints((prev) =>
        prev.map((item) => {
          if (item.id !== complaintId) return item;
          return {
            ...item,
            updatedAt: nowIso,
            timeline: [
              ...item.timeline,
              {
                id: `tl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
                status: item.status,
                label: 'Progress Note',
                note: note.trim(),
                actor: actorName || 'User',
                timestamp: nowIso,
              },
            ],
          };
        })
      );
    },
    [updateComplaints]
  );

  const verifyResolution = useCallback(
    async ({ complaintId, rating, feedback, actorName }) => {
      const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
      const nowIso = new Date().toISOString();

      return persistAction({
        endpoint: `/complaints/${complaintId}/verify`,
        method: 'post',
        body: { rating: numericRating, feedback },
        onLocalCommit: () => {
          updateComplaints((prev) =>
            prev.map((item) => {
              if (item.id !== complaintId) return item;
              return {
                ...item,
                status: 'verified',
                rating: numericRating,
                studentFeedback: feedback?.trim() || '',
                updatedAt: nowIso,
                timeline: [
                  ...item.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    status: 'verified',
                    label: `Resident Rated Repair (${numericRating}/5)`,
                    note:
                      feedback?.trim() ||
                      'Student confirmed repair quality after verification.',
                    actor: actorName || item.studentName,
                    timestamp: nowIso,
                  },
                ],
              };
            })
          );
        },
      });
    },
    [updateComplaints]
  );

  const updateStaffDutyStatus = useCallback(async (staffId, dutyStatus) => {
    const attendanceStatus =
      STAFF_DUTY_STATUS[dutyStatus]?.id === 'on_duty' ||
      STAFF_DUTY_STATUS[dutyStatus]?.id === 'on_site'
        ? 'present'
        : STAFF_DUTY_STATUS[dutyStatus]?.id === 'break'
          ? 'break'
          : 'absent';

    return persistAction({
      endpoint: `/staff/${staffId}/status`,
      method: 'patch',
      body: { dutyStatus, attendanceStatus },
      onLocalCommit: () => {
        setStaff((prev) => {
          const next = prev.map((member) =>
            member.id === staffId
              ? { ...member, dutyStatus, attendanceStatus }
              : member
          );
          persistStaff(next);
          return next;
        });
      },
    });
  }, []);

  const createAnnouncement = useCallback(
    async (payload, user) => {
      const built = buildAnnouncement(payload, user);
      return persistAction({
        endpoint: '/announcements',
        method: 'post',
        body: built,
        onLocalCommit: () => {
          updateAnnouncementsList((prev) => [built, ...prev]);
          return built;
        },
      });
    },
    [updateAnnouncementsList]
  );

  const updateAnnouncement = useCallback(
    async (id, payload, user) => {
      const existing = announcements.find((a) => a.id === id);
      const updated = buildAnnouncement(
        { ...payload, createdAt: existing?.createdAt },
        user,
        id
      );
      return persistAction({
        endpoint: `/announcements/${id}`,
        method: 'put',
        body: updated,
        onLocalCommit: () => {
          updateAnnouncementsList((prev) =>
            prev.map((item) => (item.id === id ? updated : item))
          );
          return updated;
        },
      });
    },
    [announcements, updateAnnouncementsList]
  );

  const deleteAnnouncement = useCallback(
    async (id) => {
      return persistAction({
        endpoint: `/announcements/${id}`,
        method: 'delete',
        onLocalCommit: () => {
          updateAnnouncementsList((prev) => prev.filter((item) => item.id !== id));
        },
      });
    },
    [updateAnnouncementsList]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetAllDemoData();
    setComplaints(fresh.complaints);
    setStaff(fresh.staff);
    setAnnouncements(fresh.announcements);
  }, []);

  const staffWorkload = useMemo(() => {
    const counts = {};
    for (const item of complaints) {
      if (
        item.assignedStaffId &&
        item.status !== 'resolved' &&
        item.status !== 'verified'
      ) {
        counts[item.assignedStaffId] = (counts[item.assignedStaffId] || 0) + 1;
      }
    }
    return counts;
  }, [complaints]);

  const staffStatsById = useMemo(() => {
    const map = {};
    for (const member of staff) {
      const memberTickets = complaints.filter((c) => c.assignedStaffId === member.id);
      const activeItems = memberTickets.filter(
        (c) => c.status !== 'resolved' && c.status !== 'verified'
      );
      const completedItems = memberTickets.filter(
        (c) => c.status === 'resolved' || c.status === 'verified'
      );
      const approvedCount = memberTickets.filter((c) => c.status === 'verified').length;

      map[member.id] = {
        activeCount: activeItems.length,
        completedCount: completedItems.length,
        totalCompletedMetric: (member.resolvedThisMonth || 0) + completedItems.length,
        approvedCount,
        activeItems,
        completedItems,
      };
    }
    return map;
  }, [staff, complaints]);

  const pendingApprovals = useMemo(
    () => complaints.filter((item) => item.status === 'resolved'),
    [complaints]
  );

  const value = useMemo(
    () => ({
      complaints,
      staff,
      announcements,
      staffWorkload,
      staffStatsById,
      pendingApprovals,
      apiMode: IS_API_ENABLED ? 'laravel_api' : 'local_simulation',
      createComplaint,
      assignComplaint,
      updateComplaintStatus,
      approveRepair,
      rejectRepair,
      addComplaintComment,
      verifyResolution,
      updateStaffDutyStatus,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      resetDemoData,
    }),
    [
      complaints,
      staff,
      announcements,
      staffWorkload,
      staffStatsById,
      pendingApprovals,
      createComplaint,
      assignComplaint,
      updateComplaintStatus,
      approveRepair,
      rejectRepair,
      addComplaintComment,
      verifyResolution,
      updateStaffDutyStatus,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      resetDemoData,
    ]
  );

  return <ComplaintContext.Provider value={value}>{children}</ComplaintContext.Provider>;
}
