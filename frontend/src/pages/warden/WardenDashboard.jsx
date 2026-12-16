import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  ClipboardList,
  Eye,
  Flame,
  LayoutGrid,
  Megaphone,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AnnouncementPriorityBadge,
  CategoryBadge,
  CategoryIconTile,
  DemoDataBadge,
  DutyStatusBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui/StatusBadge';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';
import { AssignStaffModal } from '../../components/complaints/AssignStaffModal';
import { RepairApprovalPanel } from '../../components/warden/RepairApprovalPanel';
import { HostelAnnouncementsPanel } from '../../components/warden/HostelAnnouncementsPanel';
import { StaffMonitoringPanel } from '../../components/warden/StaffMonitoringPanel';
import {
  COMPLAINT_STATUSES,
  getGenderForHostel,
  getHostelsByGender,
  getPrioritySurface,
  isStaffAvailable,
  MAINTENANCE_CATEGORIES,
  PRIORITY_CONFIG,
} from '../../data/constants';
import { useComplaints } from '../../hooks/useComplaints';
import { formatRelativeAge, getSlaStatus } from '../../utils/formatters';

function MiniSparkline({ points, stroke, fill }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = Math.max(1, max - min);
  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * 68 + 2;
    const y = 26 - ((val - min) / span) * 18;
    return `${x},${y}`;
  });
  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L 70,29 L 2,29 Z`;

  return (
    <svg viewBox="0 0 72 30" className="h-9 w-16 shrink-0" aria-hidden="true">
      <path d={areaPath} fill={fill} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const SPARK_TOTAL = [12, 16, 14, 19, 17, 21, 18];
const SPARK_PENDING = [8, 7, 9, 6, 5, 4, 4];

const CONTROL_TABS = [
  { id: 'overview', label: 'Overview & Complaints', icon: LayoutGrid },
  { id: 'approvals', label: 'Repair Approvals', icon: ShieldCheck },
  { id: 'announcements', label: 'Hostel Announcements', icon: Megaphone },
  { id: 'staff', label: 'Staff Monitoring', icon: Users },
];

export function WardenDashboard() {
  const {
    complaints,
    staff,
    announcements,
    staffStatsById,
    pendingApprovals,
    apiMode,
  } = useComplaints();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = CONTROL_TABS.some((t) => t.id === rawTab) ? rawTab : 'overview';
  const tabRefs = useRef([]);

  const [ticketQuery, setTicketQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [blockFilter, setBlockFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [showAllQueue, setShowAllQueue] = useState(false);

  const [inspectId, setInspectId] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'overview') next.delete('tab');
    else next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (event, index) => {
    let nextIdx = index;
    if (event.key === 'ArrowRight') nextIdx = (index + 1) % CONTROL_TABS.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (index - 1 + CONTROL_TABS.length) % CONTROL_TABS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = CONTROL_TABS.length - 1;
    else return;

    event.preventDefault();
    const targetTab = CONTROL_TABS[nextIdx];
    setActiveTab(targetTab.id);
    tabRefs.current[nextIdx]?.focus();
  };

  const availableBlocks = useMemo(
    () => getHostelsByGender(genderFilter),
    [genderFilter]
  );

  const handleGenderFilter = (nextGender) => {
    setGenderFilter(nextGender);
    if (nextGender !== 'all' && blockFilter !== 'all') {
      const valid = getHostelsByGender(nextGender);
      if (!valid.some((b) => b.name === blockFilter)) {
        setBlockFilter('all');
      }
    }
  };

  const stats = useMemo(() => {
    const open = complaints.filter(
      (c) => c.status !== 'resolved' && c.status !== 'verified'
    );
    const unassigned = open.filter((c) => !c.assignedStaffId);
    const overdue = open.filter((c) => {
      const sla = getSlaStatus(c.slaDueAt, c.status);
      return sla.overdue || sla.urgent || c.priority === 'emergency';
    });
    const availableStaff = staff.filter((m) => isStaffAvailable(m.dutyStatus)).length;

    return {
      total: complaints.length,
      openCount: open.length,
      unassignedCount: unassigned.length,
      pendingApprovalsCount: pendingApprovals.length,
      overdueCount: overdue.length,
      availableStaff,
      totalStaff: staff.length,
    };
  }, [complaints, staff, pendingApprovals.length]);

  const scopedComplaints = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (genderFilter !== 'all' && getGenderForHostel(c.hostelBlock) !== genderFilter) {
        return false;
      }
      if (blockFilter !== 'all' && c.hostelBlock !== blockFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && c.category !== categoryFilter) {
        return false;
      }
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      if (q) {
        const matches =
          c.id.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.hostelBlock.toLowerCase().includes(q) ||
          c.roomNumber.toLowerCase().includes(q) ||
          c.studentName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    complaints,
    ticketQuery,
    genderFilter,
    blockFilter,
    categoryFilter,
    priorityFilter,
    statusFilter,
  ]);

  const filteredQueue = useMemo(() => {
    const rank = { emergency: 0, high: 1, medium: 2, low: 3 };
    return scopedComplaints
      .filter((c) => (statusFilter === 'verified' ? true : c.status !== 'verified'))
      .filter((c) => {
        if (!onlyOverdue) return true;
        const sla = getSlaStatus(c.slaDueAt, c.status);
        return sla.overdue || sla.urgent || c.priority === 'emergency';
      })
      .sort((a, b) => (rank[a.priority] ?? 4) - (rank[b.priority] ?? 4));
  }, [scopedComplaints, statusFilter, onlyOverdue]);

  const categoryBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...MAINTENANCE_CATEGORIES.map(
        (cat) => scopedComplaints.filter((c) => c.category === cat.id).length
      )
    );
    return MAINTENANCE_CATEGORIES.map((cat) => {
      const count = scopedComplaints.filter((c) => c.category === cat.id).length;
      return {
        ...cat,
        count,
        pct: Math.round((count / maxCount) * 100),
      };
    });
  }, [scopedComplaints]);

  const overdueAlerts = useMemo(
    () =>
      complaints.filter((c) => {
        if (c.status === 'resolved' || c.status === 'verified') return false;
        const sla = getSlaStatus(c.slaDueAt, c.status);
        return sla.overdue || c.priority === 'emergency';
      }),
    [complaints]
  );

  const visibleQueueItems = showAllQueue
    ? filteredQueue
    : filteredQueue.slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Control Centre Top Metrics + Navigation Tabs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="cf-surface-blue min-w-0 overflow-hidden rounded-3xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-sky-500 text-white shadow-sm">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <MiniSparkline points={SPARK_TOTAL} stroke="#1D4ED8" fill="#BFDBFE" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-blue-950">Total Complaints</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-extrabold text-[#0A1633] tabular-nums">
                {stats.total}
              </p>
              <span className="text-[11px] font-bold text-teal-800">
                {stats.openCount} active · {stats.unassignedCount} unassigned
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('approvals')}
          className="cf-surface-amber min-w-0 cursor-pointer overflow-hidden rounded-3xl p-4 text-left transition hover:border-amber-500 sm:p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <MiniSparkline points={SPARK_PENDING} stroke="#D97706" fill="#FDE68A" />
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-amber-950">Pending Repair Approvals</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-extrabold text-[#0A1633] tabular-nums">
                {stats.pendingApprovalsCount}
              </p>
              <span className="text-[11px] font-bold text-amber-900 underline decoration-amber-400">
                Review repairs →
              </span>
            </div>
          </div>
        </button>

        <div className="min-w-0 overflow-hidden rounded-3xl border border-rose-300 bg-gradient-to-br from-rose-50 via-white to-amber-50/75 p-4 shadow-md shadow-rose-900/10 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-red-500 text-white shadow-sm">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveTab('overview');
                setOnlyOverdue((prev) => !prev);
              }}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                onlyOverdue
                  ? 'bg-rose-600 text-white'
                  : 'bg-white text-rose-900 ring-1 ring-rose-300 hover:bg-rose-100'
              }`}
            >
              {onlyOverdue ? 'Urgent Only' : 'Filter Urgent'}
            </button>
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-rose-950">Overdue / SLA Risk</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-extrabold text-rose-800 tabular-nums">
                {stats.overdueCount}
              </p>
              <span className="text-[11px] font-bold text-rose-800">
                Priority review
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('staff')}
          className="cf-surface-teal min-w-0 cursor-pointer overflow-hidden rounded-3xl p-4 text-left transition hover:border-teal-500 sm:p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-sm">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold text-teal-900">
              {announcements.length} notices
            </span>
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-teal-950">Staff Availability (Demo)</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-extrabold text-[#0A1633] tabular-nums">
                {stats.availableStaff}/{stats.totalStaff}
              </p>
              <span className="text-[11px] font-bold text-teal-900 underline decoration-teal-400">
                Monitor crew →
              </span>
            </div>
          </div>
        </button>
      </section>

      {/* Accessible Tab Switcher for Woxsen Warden Control Centre */}
      <div className="cf-card flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-5">
        <div
          role="tablist"
          aria-label="Warden Control Centre modules"
          className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {CONTROL_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            const badgeCount =
              tab.id === 'approvals'
                ? stats.pendingApprovalsCount
                : tab.id === 'announcements'
                  ? announcements.length
                  : null;

            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`warden-tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`relative flex shrink-0 items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  selected
                    ? 'border-b-2 border-b-teal-700 bg-gradient-to-r from-blue-700 via-sky-600 to-teal-500 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-blue-50/80 hover:text-[#0A1633]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                {badgeCount !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                      selected
                        ? 'bg-white/25 text-white'
                        : tab.id === 'approvals' && badgeCount > 0
                          ? 'bg-amber-100 text-amber-950'
                          : 'bg-blue-100 text-blue-900'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden rounded-full border border-teal-200 bg-[#F0FDFA] px-3 py-1 text-[11px] font-bold text-teal-900 md:inline-flex">
          {apiMode === 'laravel_api'
            ? 'MySQL API Persistence Active'
            : 'Demo Local Persistence · API Ready'}
        </span>
      </div>

      {/* TAB 1: OVERVIEW & COMPLAINT MANAGEMENT TRIAGE */}
      {activeTab === 'overview' && (
        <div
          role="tabpanel"
          aria-labelledby="warden-tab-overview"
          className="grid grid-cols-1 gap-5 xl:grid-cols-12"
        >
          {/* CENTER WORKSPACE */}
          <div className="min-w-0 space-y-5 xl:col-span-8">
            <section className="cf-card min-w-0 rounded-3xl p-5">
              <div className="flex flex-col gap-3 border-b border-teal-200/70 pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#0A1633]">
                      Complaint Management & Staff Dispatch
                    </h2>
                    <DemoDataBadge />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Search ticket IDs, filter Boys (5) & Girls (7) hostel blocks, and assign
                    or inspect complaints.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-full border border-teal-300 bg-[#F0FDFA] p-1">
                    {[
                      { id: 'all', label: 'All (12)' },
                      { id: 'boys', label: 'Boys (5)' },
                      { id: 'girls', label: 'Girls (7)' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleGenderFilter(tab.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          genderFilter === tab.id
                            ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-xs'
                            : 'text-slate-700 hover:text-[#0A1633]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Search + Multi-Faceted Control Filters */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={ticketQuery}
                    onChange={(e) => setTicketQuery(e.target.value)}
                    aria-label="Search complaints by ticket ID, block, or room"
                    placeholder="Search ticket ID (e.g. CF-2026-1047), block, room..."
                    className="cf-input w-full rounded-full py-2 pr-3 pl-9 text-xs font-medium"
                  />
                </div>

                <select
                  aria-label="Filter by Woxsen hostel block"
                  value={blockFilter}
                  onChange={(e) => setBlockFilter(e.target.value)}
                  className="cf-input rounded-full px-3 py-2 text-xs font-bold"
                >
                  <option value="all">
                    {genderFilter === 'boys'
                      ? 'All Boys Hostels (5)'
                      : genderFilter === 'girls'
                        ? 'All Girls Hostels (7)'
                        : 'All Hostels (12)'}
                  </option>
                  {availableBlocks.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by maintenance category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="cf-input rounded-full px-3 py-2 text-xs font-bold"
                >
                  <option value="all">All Categories</option>
                  {MAINTENANCE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortLabel}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter by priority"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="cf-input rounded-full px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="all">Priority</option>
                    {Object.values(PRIORITY_CONFIG).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="cf-input rounded-full px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="all">Status</option>
                    {Object.values(COMPLAINT_STATUSES).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Priority-Coded Triage Rows */}
              <div className="mt-4 space-y-2.5">
                {visibleQueueItems.length === 0 ? (
                  <div className="rounded-2xl border border-blue-200/80 bg-[#F8FBFF] p-5 text-center text-xs text-slate-600">
                    No hostel complaints match the selected search and filters.
                  </div>
                ) : (
                  visibleQueueItems.map((ticket) => {
                    const tech = staff.find((s) => s.id === ticket.assignedStaffId);
                    const sla = getSlaStatus(ticket.slaDueAt, ticket.status);
                    return (
                      <div
                        key={ticket.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setInspectId(ticket.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInspectId(ticket.id);
                          }
                        }}
                        aria-label={`Open complaint ${ticket.id} details`}
                        className={`flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border p-3.5 transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:flex-row sm:items-center ${getPrioritySurface(
                          ticket.priority
                        )}`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <CategoryIconTile category={ticket.category} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-blue-800">
                                {ticket.id}
                              </span>
                              <PriorityBadge priority={ticket.priority} />
                              <StatusBadge status={ticket.status} />
                            </div>
                            <p className="mt-1 truncate text-xs font-extrabold text-[#0A1633] sm:text-sm">
                              {ticket.title}
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold text-slate-700">
                              <span className="text-teal-900">{ticket.hostelBlock}</span> ·{' '}
                              {ticket.roomNumber} ·{' '}
                              {tech ? tech.name : 'Unassigned'} ·{' '}
                              <span
                                className={
                                  sla.tone === 'red'
                                    ? 'font-bold text-rose-700'
                                    : 'text-slate-600'
                                }
                              >
                                {sla.label}
                              </span>{' '}
                              ({formatRelativeAge(ticket.createdAt)})
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectId(ticket.id);
                            }}
                            aria-label={`Inspect ${ticket.id}`}
                            className="rounded-full border border-blue-200 bg-white p-2 text-slate-700 transition hover:border-teal-400 hover:text-teal-800"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAssignTarget(ticket);
                            }}
                            className="cf-btn-primary rounded-full px-3.5 py-1.5 text-xs font-bold"
                          >
                            {tech ? 'Reassign' : 'Assign'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-teal-200/70 pt-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-600">
                    Showing {visibleQueueItems.length} of {filteredQueue.length} matching
                    tickets
                  </span>
                  {filteredQueue.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllQueue((prev) => !prev)}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      {showAllQueue ? 'Collapse list' : `View all ${filteredQueue.length}`}
                    </button>
                  )}
                </div>
                <Link
                  to="/warden/complaints"
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-800 hover:underline"
                >
                  Open Full Table Console
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Bottom Varied Section Surfaces */}
            <div className="grid gap-5 md:grid-cols-2">
              <section className="cf-surface-teal rounded-3xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0A1633]">
                      Complaints by Category
                    </h3>
                    <p className="text-[11px] font-medium text-slate-700">
                      {blockFilter !== 'all'
                        ? blockFilter
                        : genderFilter === 'boys'
                          ? 'Boys Hostels'
                          : genderFilter === 'girls'
                            ? 'Girls Hostels'
                            : 'All 12 Woxsen Hostels'}
                    </p>
                  </div>
                  <Link
                    to="/warden/analytics"
                    className="text-xs font-bold text-teal-900 hover:underline"
                  >
                    Full Report →
                  </Link>
                </div>

                <div className="space-y-3">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.id}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <CategoryIconTile category={cat.id} size="sm" />
                          <span className="font-bold text-[#0A1633]">{cat.label}</span>
                        </div>
                        <span className="font-mono font-extrabold text-[#0A1633]">
                          {cat.count}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/90">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${cat.barColor}`}
                          style={{ width: `${Math.max(8, cat.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="cf-surface-blue flex flex-col justify-between rounded-3xl p-5">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0A1633]">
                        Hostel Block Queue Summary
                      </h3>
                      <p className="text-[11px] font-medium text-slate-700">
                        {availableBlocks.length} blocks matching current gender filter
                      </p>
                    </div>
                    <BarChart3 className="h-4 w-4 text-blue-800" aria-hidden="true" />
                  </div>

                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {availableBlocks.map((block) => {
                      const blockItems = complaints.filter(
                        (c) => c.hostelBlock === block.name
                      );
                      const openCount = blockItems.filter(
                        (c) => c.status !== 'resolved' && c.status !== 'verified'
                      ).length;
                      return (
                        <Link
                          key={block.id}
                          to={`/warden/complaints?block=${encodeURIComponent(block.name)}`}
                          className="flex items-center justify-between rounded-2xl border border-blue-200 bg-white/95 px-3.5 py-2.5 text-xs transition hover:border-teal-500"
                        >
                          <div className="flex items-center gap-2.5">
                            <Building2
                              className="h-4 w-4 shrink-0 text-blue-700"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-bold text-[#0A1633]">{block.name}</p>
                              <p className="text-[10px] font-semibold text-slate-600">
                                {block.gender === 'boys' ? 'Boys' : 'Girls'} ·{' '}
                                {block.deskLabel}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                              openCount > 0
                                ? 'bg-blue-100 text-blue-950'
                                : 'bg-emerald-100 text-emerald-950'
                            }`}
                          >
                            {openCount} open
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <Link
                  to="/warden/analytics"
                  className="cf-btn-primary mt-4 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  Explore Maintenance Analytics
                </Link>
              </section>
            </div>
          </div>

          {/* RIGHT CONTROL SIDEBAR */}
          <aside className="min-w-0 space-y-5 xl:col-span-4">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-800 via-sky-600 to-teal-500 p-5 text-white shadow-lg shadow-teal-700/25">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-teal-100 uppercase">
                    Woxsen SLA Compliance (Demo)
                  </p>
                  <p className="mt-1 font-mono text-3xl font-extrabold">94.2%</p>
                  <p className="mt-1 text-xs text-sky-100">
                    Median turnaround 4.8 hrs across 12 hostels
                  </p>
                  <Link
                    to="/warden/complaints"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-blue-900 transition hover:bg-teal-50"
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Manage & Assign
                  </Link>
                </div>
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-emerald-300 bg-white/15 font-mono text-sm font-extrabold">
                  94%
                </div>
              </div>
            </div>

            {/* Repair Approval Quick Preview */}
            <section className="cf-surface-emerald rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0A1633]">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Pending Repair Approvals ({pendingApprovals.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('approvals')}
                  className="text-xs font-bold text-emerald-900 hover:underline"
                >
                  Open Queue →
                </button>
              </div>
              {pendingApprovals.length === 0 ? (
                <p className="rounded-2xl bg-white/85 p-3 text-xs text-slate-600">
                  All technician repairs have been reviewed by the Warden desk.
                </p>
              ) : (
                <div className="space-y-2">
                  {pendingApprovals.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setInspectId(item.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-white/95 p-3 text-left text-xs transition hover:border-emerald-500"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[11px] font-bold text-emerald-900">
                          {item.id} · {item.hostelBlock}
                        </span>
                        <p className="truncate font-bold text-[#0A1633]">{item.title}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-950">
                        Verify
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Maintenance Staff Load & Attendance Summary */}
            <section className="cf-card rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0A1633]">
                  Maintenance Staff Load
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('staff')}
                  className="text-xs font-bold text-teal-800 hover:underline"
                >
                  Monitor All →
                </button>
              </div>
              <div className="space-y-2.5">
                {staff.map((member) => {
                  const metrics = staffStatsById[member.id] || {
                    activeCount: 0,
                    completedCount: 0,
                  };
                  return (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-teal-200/75 bg-gradient-to-r from-white to-[#F0FDFA]/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-[11px] font-bold text-white">
                            {member.initials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0A1633]">
                              {member.name}
                            </p>
                            <p className="truncate text-[11px] font-medium text-slate-600">
                              {member.roleTitle}
                            </p>
                          </div>
                        </div>
                        <DutyStatusBadge dutyStatus={member.dutyStatus} />
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-teal-100 pt-2 text-[11px]">
                        <span className="font-mono font-bold text-teal-800">
                          {metrics.activeCount} active · {metrics.completedCount} done
                        </span>
                        <span className="font-mono font-bold text-amber-700">
                          {member.avgResolutionHours}h avg · ★ {member.rating}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Hostel Announcements Quick Widget */}
            <section className="cf-card rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0A1633]">
                  <Megaphone className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Hostel Announcements
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('announcements')}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  Manage →
                </button>
              </div>
              <div className="space-y-2">
                {announcements.slice(0, 2).map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-2xl border border-blue-200/75 bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <AnnouncementPriorityBadge priority={ann.priority} />
                      <span className="font-mono text-[10px] font-semibold text-slate-500">
                        {ann.date}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-bold text-[#0A1633]">{ann.title}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="cf-surface-amber rounded-3xl p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
                <AlertTriangle className="h-4 w-4 text-rose-700" aria-hidden="true" />
                Overdue & Urgent Alerts
              </h3>
              <div className="space-y-2.5">
                {overdueAlerts.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectId(item.id)}
                    className={`w-full rounded-2xl border p-3 text-left transition ${getPrioritySurface(
                      item.priority
                    )}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-rose-900">
                        {item.id}
                      </span>
                      <CategoryBadge category={item.category} compact />
                    </div>
                    <p className="mt-1 truncate text-xs font-extrabold text-[#0A1633]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-rose-800">
                      {item.hostelBlock} · {item.roomNumber}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* TAB 2: REPAIR APPROVALS */}
      {activeTab === 'approvals' && (
        <div role="tabpanel" aria-labelledby="warden-tab-approvals">
          <RepairApprovalPanel onInspect={(id) => setInspectId(id)} />
        </div>
      )}

      {/* TAB 3: HOSTEL ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div role="tabpanel" aria-labelledby="warden-tab-announcements">
          <HostelAnnouncementsPanel />
        </div>
      )}

      {/* TAB 4: STAFF MONITORING */}
      {activeTab === 'staff' && (
        <div role="tabpanel" aria-labelledby="warden-tab-staff">
          <StaffMonitoringPanel onInspectComplaint={(id) => setInspectId(id)} />
        </div>
      )}

      <ComplaintDetailModal
        complaintId={inspectId}
        open={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
        onRequestAssign={(c) => setAssignTarget(c)}
      />

      <AssignStaffModal
        key={assignTarget?.id || 'assign-none'}
        complaint={assignTarget}
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
      />
    </div>
  );
}
