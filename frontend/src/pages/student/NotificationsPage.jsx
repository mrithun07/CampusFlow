import { useMemo, useState } from 'react';
import { Bell, CheckCheck, Megaphone, Wrench } from 'lucide-react';
import { AnnouncementPriorityBadge, DemoDataBadge } from '../../components/ui/StatusBadge';
import { doesAnnouncementTargetBlock, ROLES } from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { formatDateTime } from '../../utils/formatters';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';

export function NotificationsPage() {
  const { user } = useAuth();
  const { complaints, announcements } = useComplaints();
  const [filter, setFilter] = useState('all');
  const [readIds, setReadIds] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const ticketUpdates = useMemo(() => {
    const myItems = complaints.filter((c) => c.studentId === user?.id);
    return myItems.flatMap((ticket) =>
      ticket.timeline.map((event) => ({
        id: `${ticket.id}-${event.id}`,
        ticketId: ticket.id,
        title: `${ticket.id} · ${event.label}`,
        detail: event.note,
        actor: event.actor,
        timestamp: event.timestamp,
        kind: 'ticket',
      }))
    );
  }, [complaints, user]);

  const visibleItems = useMemo(() => {
    const filteredAnnouncements = (announcements || []).filter((n) =>
      user?.role === ROLES.STUDENT
        ? doesAnnouncementTargetBlock(n, user?.hostelBlock)
        : true
    );
    const notices = filteredAnnouncements.map((n) => ({
      id: n.id,
      title: n.title,
      detail: n.description || n.detail,
      priority: n.priority,
      date: n.date,
      isDemo: n.isDemo,
      targetLabel:
        n.targetScope === 'all'
          ? 'All Hostels'
          : n.targetScope === 'boys'
            ? 'Boys Hostels'
            : n.targetScope === 'girls'
              ? 'Girls Hostels'
              : (n.targetBlocks || []).join(', '),
      timestamp: n.updatedAt || `${n.date || '2026-12-16'}T09:00:00+05:30`,
      kind: 'announcement',
    }));

    const merged = [...notices, ...ticketUpdates].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    if (filter === 'all') return merged;
    return merged.filter((item) => item.kind === filter);
  }, [announcements, user, ticketUpdates, filter]);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 sm:px-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Updates' },
              { id: 'ticket', label: 'Ticket Activity' },
              { id: 'announcement', label: 'Hostel Advisories' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-blue-100 bg-[#F8FBFF] text-slate-600 hover:border-blue-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReadIds(visibleItems.map((i) => i.id))}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all read
          </button>
        </div>

        <div className="space-y-3">
          {visibleItems.map((item) => {
            const isRead = readIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`cf-card rounded-2xl p-4 transition ${
                  isRead ? 'opacity-75' : 'border-blue-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      item.kind === 'announcement'
                        ? 'bg-sky-50 text-sky-600'
                        : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    {item.kind === 'announcement' ? (
                      <Megaphone className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#0F1E3D]">{item.title}</p>
                        {item.priority && <AnnouncementPriorityBadge priority={item.priority} />}
                        {item.targetLabel && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                            {item.targetLabel}
                          </span>
                        )}
                        {item.isDemo && <DemoDataBadge label="Demo" />}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatDateTime(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                    {item.ticketId && (
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.ticketId)}
                        className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Inspect Ticket {item.ticketId} →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="space-y-4 lg:col-span-4">
        <div className="cf-card rounded-3xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F1E3D]">
            <Bell className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Notification Preferences
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Updates for <span className="font-semibold text-[#0F1E3D]">{user?.hostelBlock}</span>{' '}
            and Room <span className="font-mono font-semibold text-blue-700">{user?.roomNumber}</span>{' '}
            are pushed automatically whenever a warden assigns a technician or a repair completes.
          </p>
        </div>
      </aside>

      <ComplaintDetailModal
        complaintId={selectedId}
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
