import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  ImagePlus,
  Megaphone,
  Paperclip,
  Plus,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AnnouncementPriorityBadge,
  CategoryIconTile,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui/StatusBadge';
import { TimelineStepper } from '../../components/ui/TimelineStepper';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import {
  doesAnnouncementTargetBlock,
  getGenderForHostel,
  getHostelsByGender,
  getPrioritySurface,
  HOSTEL_GENDERS,
  MAINTENANCE_CATEGORIES,
  PRIORITY_CONFIG,
} from '../../data/constants';
import { preparePhotoAttachments } from '../../services/campusFlowService';
import { formatRelativeAge, getSlaStatus } from '../../utils/formatters';

const BASE_WEEKLY_ACTIVITY = [
  { day: 'Mon', submitted: 1, resolved: 1, label: 'Monday (Demo)' },
  { day: 'Tue', submitted: 2, resolved: 1, label: 'Tuesday (Demo)' },
  { day: 'Wed', submitted: 1, resolved: 2, label: 'Wednesday (Demo)' },
  { day: 'Thu', submitted: 3, resolved: 2, label: 'Thursday (Demo)' },
  { day: 'Fri', submitted: 2, resolved: 1, label: 'Friday (Demo)' },
  { day: 'Sat', submitted: 1, resolved: 2, label: 'Saturday (Demo)' },
  { day: 'Sun', submitted: 0, resolved: 1, label: 'Sunday (Demo)' },
];

const CATEGORY_CHART_TICKS = {
  electrical: 'Elec',
  plumbing: 'Plumb',
  network: 'Wi-Fi',
  carpentry: 'Carp',
  hvac: 'HVAC',
  housekeeping: 'Clean',
};

export function StudentDashboard() {
  const { user } = useAuth();
  const { complaints, staff, announcements, createComplaint } = useComplaints();
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState(null);

  // Interactive activity chart state
  const [chartMode, setChartMode] = useState('weekly'); // 'weekly' | 'category'
  const [activeBarIndex, setActiveBarIndex] = useState(3);

  // Enhanced inline complaint submission state (auto-populated from student profile)
  const profileGender =
    user?.gender || getGenderForHostel(user?.hostelBlock) || 'boys';
  const [overrideLocation, setOverrideLocation] = useState(false);
  const [customGender, setCustomGender] = useState(profileGender);
  const [customHostel, setCustomHostel] = useState(user?.hostelBlock || 'Tower 1');
  const [customRoom, setCustomRoom] = useState(user?.roomNumber || 'Configurable');
  const [customFloor, setCustomFloor] = useState(user?.floor || 'Configurable');

  const [quickCategory, setQuickCategory] = useState('electrical');
  const [quickPriority, setQuickPriority] = useState('medium');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDescription, setQuickDescription] = useState('');
  const [quickAttachments, setQuickAttachments] = useState([]);

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.studentId === user?.id),
    [complaints, user]
  );

  const stats = useMemo(() => {
    const pending = myComplaints.filter(
      (c) => !['resolved', 'verified'].includes(c.status)
    ).length;
    const resolved = myComplaints.filter((c) =>
      ['resolved', 'verified'].includes(c.status)
    ).length;
    const needsRating = myComplaints.filter(
      (c) => c.status === 'verified' && !c.rating
    ).length;
    const awaitingWardenApproval = myComplaints.filter(
      (c) => c.status === 'resolved'
    ).length;
    return {
      total: myComplaints.length,
      pending,
      resolved,
      needsRating,
      awaitingWardenApproval,
    };
  }, [myComplaints]);

  const targetedAnnouncements = useMemo(
    () =>
      (announcements || []).filter((item) =>
        doesAnnouncementTargetBlock(item, user?.hostelBlock)
      ),
    [announcements, user?.hostelBlock]
  );

  // Live weekly activity enriched with newly created student tickets
  const weeklyData = useMemo(() => {
    const extraToday = Math.max(0, myComplaints.length - 6);
    const computed = BASE_WEEKLY_ACTIVITY.map((entry, idx) => {
      const submitted = idx === 6 ? entry.submitted + extraToday : entry.submitted;
      const totalActivity = submitted + entry.resolved;
      return {
        ...entry,
        submitted,
        totalActivity,
      };
    });
    const maxVal = Math.max(1, ...computed.map((d) => d.totalActivity));
    return computed.map((d) => ({
      ...d,
      heightPct: Math.max(18, Math.round((d.totalActivity / maxVal) * 95)),
    }));
  }, [myComplaints.length]);

  const categoryData = useMemo(() => {
    const counts = MAINTENANCE_CATEGORIES.map((cat) => {
      const count = myComplaints.filter((c) => c.category === cat.id).length;
      return {
        id: cat.id,
        day: CATEGORY_CHART_TICKS[cat.id] || cat.shortLabel.slice(0, 5),
        label: cat.label,
        count,
        barColor: cat.barColor,
      };
    });
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return counts.map((c) => ({
      ...c,
      heightPct: c.count === 0 ? 16 : Math.max(24, Math.round((c.count / maxCount) * 95)),
    }));
  }, [myComplaints]);

  const featuredActiveTicket = useMemo(
    () =>
      myComplaints.find((c) => !['verified'].includes(c.status)) ||
      myComplaints[0] ||
      null,
    [myComplaints]
  );

  const featuredTech = staff.find(
    (s) => s.id === featuredActiveTicket?.assignedStaffId
  );

  const activeHostels = getHostelsByGender(customGender);

  const handleOverrideGender = (nextGender) => {
    setCustomGender(nextGender);
    const list = getHostelsByGender(nextGender);
    if (!list.some((b) => b.name === customHostel)) {
      setCustomHostel(list[0]?.name || '');
    }
  };

  const handleFilePick = async (event) => {
    const prepared = await preparePhotoAttachments(event.target.files, 3);
    setQuickAttachments((prev) => [...prev, ...prepared].slice(0, 3));
    event.target.value = '';
  };

  const removeAttachment = (name) => {
    setQuickAttachments((prev) => prev.filter((item) => item.name !== name));
  };

  const handleQuickSubmit = (event) => {
    event.preventDefault();
    if (quickTitle.trim().length < 6 || quickDescription.trim().length < 10) return;

    const targetBlock = overrideLocation
      ? customHostel
      : user?.hostelBlock || 'Tower 1';
    const targetRoom = overrideLocation
      ? customRoom.trim() || 'Configurable'
      : user?.roomNumber || 'Configurable';
    const targetFloor = overrideLocation
      ? customFloor.trim() || 'Configurable'
      : user?.floor || 'Configurable';

    const created = createComplaint(
      {
        title: quickTitle,
        description: quickDescription,
        category: quickCategory,
        priority: quickPriority,
        hostelBlock: targetBlock,
        floor: targetFloor,
        roomNumber: targetRoom,
        preferredSlot: '02:00 PM – 05:00 PM',
        attachments: quickAttachments.map((a) => ({
          name: a.name,
          url: a.url || a.previewUrl || '',
          sizeLabel: a.sizeLabel,
        })),
      },
      user
    );

    setQuickTitle('');
    setQuickDescription('');
    setQuickAttachments([]);
    showToast({
      title: `Ticket ${created.id} submitted`,
      description: `Routed to ${targetBlock} (${targetRoom}).`,
    });
  };

  const activeChartItem =
    chartMode === 'weekly'
      ? weeklyData[activeBarIndex] || weeklyData[0]
      : categoryData[activeBarIndex] || categoryData[0];

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* LEFT MAIN COLUMN */}
      <div className="space-y-5 xl:col-span-4">
        {/* Welcome Section: Student Name, Gender, Hostel Block & Room dynamically from profile */}
        <section className="cf-surface-blue relative overflow-hidden rounded-3xl p-5 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-teal-300/30"
          />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-white px-3 py-1 text-[11px] font-bold text-teal-950 shadow-2xs">
                <Building2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                Woxsen Residence
              </span>
              <div className="flex items-center gap-1.5">
                {user?.isDemo && <DemoDataBadge />}
                <Link
                  to="/student/profile"
                  className="inline-flex items-center gap-1 rounded-full border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0A1633] transition hover:border-teal-500 hover:text-teal-800"
                >
                  <Settings2 className="h-3 w-3" aria-hidden="true" />
                  Edit Profile
                </Link>
              </div>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0A1633]">
              Welcome, {user?.name}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#1E293B]">
              {user?.department} ·{' '}
              <span className="font-mono font-bold text-blue-800">{user?.code}</span>
            </p>

            {/* Dynamic Profile Attributes Grid */}
            <dl className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-white bg-white/95 p-3.5 shadow-xs">
              <div>
                <dt className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Gender
                </dt>
                <dd className="mt-0.5 text-xs font-extrabold text-[#0A1633]">
                  {profileGender === 'girls' ? 'Girls Hostel' : 'Boys Hostel'}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Hostel Block
                </dt>
                <dd className="mt-0.5 text-xs font-extrabold text-blue-800">
                  {user?.hostelBlock}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Room
                </dt>
                <dd className="mt-0.5 truncate font-mono text-xs font-extrabold text-teal-800">
                  {user?.roomNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Floor
                </dt>
                <dd className="mt-0.5 truncate font-mono text-xs font-bold text-slate-700">
                  {user?.floor}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link
                to="/student/submit"
                className="cf-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Full Complaint Form
              </Link>
              <Link
                to="/student/complaints"
                className="inline-flex items-center justify-center rounded-full border border-teal-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0A1633] transition hover:border-teal-500 hover:text-teal-800"
              >
                My Tickets
              </Link>
            </div>
          </div>
        </section>

        {/* Clickable Recent Maintenance Requests */}
        <section className="cf-card rounded-3xl p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A1633]">
                Recent Maintenance Requests
              </h3>
              <p className="text-[11px] text-slate-600">
                Click any card for full details & status timeline
              </p>
            </div>
            <Link
              to="/student/complaints"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              See all →
            </Link>
          </div>

          <div className="space-y-3">
            {myComplaints.slice(0, 4).map((ticket) => {
              const sla = getSlaStatus(ticket.slaDueAt, ticket.status);
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedId(ticket.id)}
                  className={`cf-card-interactive flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left ${getPrioritySurface(
                    ticket.priority
                  )}`}
                >
                  <CategoryIconTile category={ticket.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-blue-800">
                        {ticket.id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={ticket.priority} />
                        <span className="font-mono text-[10px] font-semibold text-slate-500">
                          {formatRelativeAge(ticket.updatedAt)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 truncate text-xs font-extrabold text-[#0A1633]">
                      {ticket.title}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={ticket.status} />
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          sla.tone === 'red'
                            ? 'text-rose-800'
                            : sla.tone === 'amber'
                              ? 'text-amber-800'
                              : sla.tone === 'emerald'
                                ? 'text-emerald-800'
                                : 'text-slate-700'
                        }`}
                      >
                        {sla.label}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* MIDDLE COLUMN */}
      <div className="space-y-5 xl:col-span-5">
        <section className="grid gap-4 sm:grid-cols-12">
          {/* Interactive Maintenance Activity Chart */}
          <div className="cf-surface-teal rounded-3xl p-5 sm:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0A1633]">
                  Maintenance Activity
                </h3>
                <p className="text-[11px] font-medium text-slate-600">
                  Tap or hover bars to inspect
                </p>
              </div>
              <div className="flex rounded-full border border-teal-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setChartMode('weekly');
                    setActiveBarIndex(3);
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                    chartMode === 'weekly'
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 hover:text-[#0A1633]'
                  }`}
                >
                  7D
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChartMode('category');
                    setActiveBarIndex(0);
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                    chartMode === 'category'
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 hover:text-[#0A1633]'
                  }`}
                >
                  Trades
                </button>
              </div>
            </div>

            {/* Interactive readout pill */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-teal-200 bg-white/90 px-3 py-1.5 text-[11px]">
              <span className="truncate font-bold text-[#0A1633]">
                {activeChartItem?.label}
              </span>
              {chartMode === 'weekly' ? (
                <span className="shrink-0 font-mono font-bold text-teal-800">
                  {activeChartItem?.submitted} raised · {activeChartItem?.resolved} fixed
                </span>
              ) : (
                <span className="shrink-0 font-mono font-bold text-blue-800">
                  {activeChartItem?.count} ticket(s)
                </span>
              )}
            </div>

            <div
              className={`mt-4 grid h-28 items-end gap-1.5 px-0.5 ${
                chartMode === 'weekly' ? 'grid-cols-7' : 'grid-cols-6'
              }`}
            >
              {(chartMode === 'weekly' ? weeklyData : categoryData).map((bar, idx) => {
                const isSelected = idx === activeBarIndex;
                return (
                  <button
                    key={bar.day}
                    type="button"
                    onMouseEnter={() => setActiveBarIndex(idx)}
                    onClick={() => setActiveBarIndex(idx)}
                    aria-label={
                      chartMode === 'weekly'
                        ? `${bar.label}: ${bar.submitted} raised, ${bar.resolved} fixed`
                        : `${bar.label}: ${bar.count} tickets`
                    }
                    className="group flex min-w-0 flex-col items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-teal-600"
                  >
                    <div className="flex h-20 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[24px] rounded-full transition-all ${
                          isSelected
                            ? chartMode === 'category'
                              ? `bg-gradient-to-t ${bar.barColor} shadow-md`
                              : 'bg-gradient-to-t from-blue-700 via-sky-500 to-teal-400 shadow-md shadow-teal-600/30'
                            : 'bg-teal-200/85 group-hover:bg-teal-300'
                        }`}
                        style={{ height: `${bar.heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        isSelected ? 'text-teal-950 underline underline-offset-2' : 'text-slate-600'
                      }`}
                    >
                      {bar.day}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:col-span-5 sm:grid-cols-1">
            <div className="cf-surface-blue flex items-center justify-between rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3">
              <div>
                <p className="text-[11px] font-bold text-blue-950">Total</p>
                <p className="font-mono text-xl font-extrabold text-[#0A1633] tabular-nums sm:text-2xl">
                  {stats.total}
                </p>
              </div>
              <span className="hidden rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-blue-900 shadow-2xs sm:inline">
                Tickets
              </span>
            </div>

            <div className="cf-surface-amber flex items-center justify-between rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3">
              <div>
                <p className="text-[11px] font-bold text-amber-950">Pending</p>
                <p className="font-mono text-xl font-extrabold text-amber-900 tabular-nums sm:text-2xl">
                  {stats.pending}
                </p>
              </div>
              <Clock className="hidden h-5 w-5 text-amber-700 sm:block" aria-hidden="true" />
            </div>

            <div className="cf-surface-emerald flex items-center justify-between rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3">
              <div>
                <p className="text-[11px] font-bold text-emerald-950">Resolved</p>
                <p className="font-mono text-xl font-extrabold text-emerald-900 tabular-nums sm:text-2xl">
                  {stats.resolved}
                </p>
              </div>
              <CheckCircle2
                className="hidden h-5 w-5 text-emerald-700 sm:block"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* Clickable Active Complaint Status Timeline Card */}
        {featuredActiveTicket && (
          <section
            role="button"
            tabIndex={0}
            onClick={() => setSelectedId(featuredActiveTicket.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedId(featuredActiveTicket.id);
              }
            }}
            className="cf-card cf-card-interactive cursor-pointer rounded-3xl p-5 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-800">
                    {featuredActiveTicket.id}
                  </span>
                  <PriorityBadge priority={featuredActiveTicket.priority} />
                  {featuredActiveTicket.isDemo && <DemoDataBadge />}
                </div>
                <h3 className="mt-1.5 text-sm font-extrabold text-[#0A1633]">
                  {featuredActiveTicket.title}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-slate-600">
                  {featuredTech
                    ? `Assigned: ${featuredTech.name}`
                    : 'Awaiting Warden technician dispatch'}
                </p>
              </div>

              <span className="cf-btn-teal inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold">
                Full Timeline
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>

            <TimelineStepper
              status={featuredActiveTicket.status}
              timeline={featuredActiveTicket.timeline}
              compact
            />
          </section>
        )}

        {/* Enhanced Quick Complaint Submission: Category, Description, Priority, Image, Auto-populated Hostel/Room */}
        <section className="cf-surface-blue rounded-3xl p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A1633]">
                Submit Maintenance Complaint
              </h3>
              <p className="text-[11px] font-semibold text-slate-700">
                Auto-populated from your profile (editable if reporting another area)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOverrideLocation((prev) => !prev)}
              className="rounded-full border border-blue-300 bg-white px-3 py-1 text-[11px] font-bold text-blue-800 transition hover:border-teal-500"
            >
              {overrideLocation ? 'Use Profile Room' : 'Change Hostel / Room'}
            </button>
          </div>

          <form onSubmit={handleQuickSubmit} className="space-y-3.5">
            {/* Auto-populated location badge OR gender-filtered override */}
            {!overrideLocation ? (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-slate-500">Auto-Filled Location:</span>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-bold text-blue-950">
                  {profileGender === 'girls' ? 'Girls' : 'Boys'}
                </span>
                <span className="font-extrabold text-[#0A1633]">{user?.hostelBlock}</span>
                <span className="font-mono font-bold text-teal-800">
                  · {user?.roomNumber} ({user?.floor})
                </span>
              </div>
            ) : (
              <div className="grid gap-2.5 rounded-2xl border border-blue-200 bg-white/95 p-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-[#0A1633]">
                    Hostel Category
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HOSTEL_GENDERS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleOverrideGender(g.id)}
                        className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                          customGender === g.id
                            ? 'border-teal-600 bg-teal-100 text-teal-950'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {g.id === 'boys' ? 'Boys (5)' : 'Girls (7)'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="dash-hostel"
                    className="mb-1 block text-[11px] font-bold text-[#0A1633]"
                  >
                    Hostel Block
                  </label>
                  <select
                    id="dash-hostel"
                    value={customHostel}
                    onChange={(e) => setCustomHostel(e.target.value)}
                    className="cf-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    {activeHostels.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="dash-room"
                    className="mb-1 block text-[11px] font-bold text-[#0A1633]"
                  >
                    Room / Area
                  </label>
                  <input
                    id="dash-room"
                    type="text"
                    required
                    value={customRoom}
                    onChange={(e) => setCustomRoom(e.target.value)}
                    className="cf-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dash-floor"
                    className="mb-1 block text-[11px] font-bold text-[#0A1633]"
                  >
                    Floor
                  </label>
                  <input
                    id="dash-floor"
                    type="text"
                    required
                    value={customFloor}
                    onChange={(e) => setCustomFloor(e.target.value)}
                    className="cf-input w-full rounded-xl px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}

            {/* Category */}
            <div>
              <span className="mb-1.5 block text-[11px] font-bold text-[#0A1633]">
                Category
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MAINTENANCE_CATEGORIES.map((cat) => {
                  const selected = quickCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setQuickCategory(cat.id)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                        selected
                          ? 'border-blue-800 bg-blue-800 text-white shadow-xs'
                          : `${cat.accent} hover:brightness-95`
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Priority */}
            <div>
              <span className="mb-1.5 block text-[11px] font-bold text-[#0A1633]">
                Priority
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.values(PRIORITY_CONFIG).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setQuickPriority(p.id)}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                      quickPriority === p.id
                        ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                        : `${p.badgeClass} hover:brightness-95`
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject & Description */}
            <div className="space-y-2">
              <input
                type="text"
                required
                minLength={6}
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                aria-label="Complaint subject"
                placeholder="Subject (e.g., Corridor switchboard sparks)..."
                className="cf-input w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />
              <textarea
                rows={2}
                required
                minLength={10}
                value={quickDescription}
                onChange={(e) => setQuickDescription(e.target.value)}
                aria-label="Complaint description"
                placeholder="Describe the maintenance issue in detail..."
                className="cf-input w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>

            {/* Image attachment + Submit row */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-teal-300 bg-white px-3.5 py-2 text-xs font-bold text-teal-900 transition hover:border-teal-500">
                <ImagePlus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Attach Image ({quickAttachments.length}/3)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilePick}
                  className="visually-hidden"
                />
              </label>

              <button
                type="submit"
                className="cf-btn-primary inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Submit Complaint
              </button>
            </div>

            {quickAttachments.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-3">
                {quickAttachments.map((file) => (
                  <div
                    key={file.name}
                    className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white p-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {file.previewUrl ? (
                        <img
                          src={file.previewUrl}
                          alt={file.name}
                          className="h-8 w-8 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                      )}
                      <span className="truncate text-[11px] font-bold text-[#0A1633]">
                        {file.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(file.name)}
                      aria-label={`Remove ${file.name}`}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </section>
      </div>

      {/* RIGHT COLUMN */}
      <aside className="space-y-5 xl:col-span-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-800 via-sky-600 to-teal-500 p-5 text-white shadow-lg shadow-teal-700/25">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full bg-white/15"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-teal-100 uppercase">
                Woxsen SLA Target
              </p>
              <p className="mt-1 text-lg font-extrabold leading-snug">
                94% On-Time Resolution
              </p>
              <Link
                to="/student/submit"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-blue-900 shadow-sm transition hover:bg-teal-50"
              >
                Full Form →
              </Link>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-emerald-300 bg-white/15 font-mono text-sm font-extrabold">
              94%
            </div>
          </div>
        </div>

        <section className="cf-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
              <Bell className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Notifications
            </h3>
            <Link
              to="/student/notifications"
              className="text-[11px] font-bold text-teal-700 hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-2.5">
            {stats.needsRating > 0 && (
              <button
                type="button"
                onClick={() => {
                  const rateTicket = myComplaints.find(
                    (c) => c.status === 'verified' && !c.rating
                  );
                  if (rateTicket) setSelectedId(rateTicket.id);
                }}
                className="cf-surface-emerald w-full cursor-pointer rounded-2xl p-3 text-left transition hover:border-emerald-500"
              >
                <p className="text-xs font-extrabold text-emerald-950">
                  {stats.needsRating} Approved Repair Ready to Rate
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-emerald-900">
                  Warden verified completion — tap to rate quality.
                </p>
              </button>
            )}

            {stats.awaitingWardenApproval > 0 && (
              <button
                type="button"
                onClick={() => {
                  const resTicket = myComplaints.find((c) => c.status === 'resolved');
                  if (resTicket) setSelectedId(resTicket.id);
                }}
                className="cf-surface-amber w-full cursor-pointer rounded-2xl p-3 text-left transition hover:border-amber-500"
              >
                <p className="text-xs font-extrabold text-amber-950">
                  {stats.awaitingWardenApproval} Repair Pending Warden Review
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-amber-900">
                  Technician completed repair; awaiting Warden approval.
                </p>
              </button>
            )}

            {featuredActiveTicket && (
              <button
                type="button"
                onClick={() => setSelectedId(featuredActiveTicket.id)}
                className="cf-surface-blue w-full cursor-pointer rounded-2xl p-3 text-left transition hover:border-blue-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#0A1633]">
                    Active · {featuredActiveTicket.id}
                  </p>
                  {featuredActiveTicket.isDemo && <DemoDataBadge label="Demo" />}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#1E293B]">
                  {featuredTech
                    ? `${featuredTech.name} assigned for ${featuredActiveTicket.hostelBlock}.`
                    : `Queued for ${featuredActiveTicket.hostelBlock} triage.`}
                </p>
              </button>
            )}
          </div>
        </section>

        <section className="cf-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
              <Megaphone className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Hostel Announcements
            </h3>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-800">
              {user?.hostelBlock || 'Campus'}
            </span>
          </div>
          <div className="space-y-2.5">
            {targetedAnnouncements.length === 0 ? (
              <p className="rounded-2xl border border-blue-100 bg-white/80 p-3 text-xs text-slate-600">
                No announcements currently posted for {user?.hostelBlock}.
              </p>
            ) : (
              targetedAnnouncements.slice(0, 4).map((notice) => (
                <div
                  key={notice.id}
                  className={`rounded-2xl p-3 ${
                    notice.priority === 'emergency'
                      ? 'border border-rose-300 bg-rose-50/85'
                      : notice.priority === 'high'
                        ? 'cf-surface-amber'
                        : notice.priority === 'low'
                          ? 'cf-surface-blue'
                          : 'cf-surface-teal'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <AnnouncementPriorityBadge priority={notice.priority} />
                    <div className="flex items-center gap-1.5">
                      {notice.date && (
                        <span className="font-mono text-[10px] font-semibold text-slate-600">
                          {notice.date}
                        </span>
                      )}
                      {notice.isDemo && <DemoDataBadge label="Demo" />}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs font-extrabold text-[#0A1633]">
                    {notice.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#1E293B]">
                    {notice.description || notice.detail}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="cf-surface-teal mt-4 flex items-center justify-between rounded-2xl p-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0A1633]">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Hostel Help Desk
            </span>
            <span className="font-bold text-teal-900">24×7 Portal</span>
          </div>
        </section>
      </aside>

      <ComplaintDetailModal
        complaintId={selectedId}
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
