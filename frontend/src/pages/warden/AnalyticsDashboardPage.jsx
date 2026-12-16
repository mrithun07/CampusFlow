import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { KpiCard } from '../../components/ui/KpiCard';
import { SortableTable } from '../../components/ui/SortableTable';
import { DutyStatusBadge } from '../../components/ui/StatusBadge';
import {
  getHostelsByGender,
  MAINTENANCE_CATEGORIES,
} from '../../data/constants';
import { ANALYTICS_SERIES } from '../../data/seedData';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { exportCsvReport } from '../../utils/formatters';

function LightChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-blue-300 bg-white/95 px-3.5 py-2.5 text-xs shadow-xl shadow-blue-900/15 backdrop-blur-md">
      <p className="mb-1.5 font-extrabold text-[#0B1530]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-bold text-[#0B1530] tabular-nums">
              {entry.value}
              {entry.name.includes('SLA') ? '%' : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsDashboardPage() {
  const { complaints, staff, staffWorkload } = useComplaints();
  const { showToast } = useToast();
  const [range, setRange] = useState('30d');
  const [hostelGroup, setHostelGroup] = useState('boys'); // 'boys' | 'girls'

  const series = ANALYTICS_SERIES[range] || ANALYTICS_SERIES['30d'];

  const categoryData = useMemo(() => {
    const baseline = {
      electrical: 42,
      plumbing: 36,
      network: 28,
      carpentry: 22,
      hvac: 19,
      housekeeping: 24,
    };
    return MAINTENANCE_CATEGORIES.map((cat) => {
      const live = complaints.filter((c) => c.category === cat.id).length;
      const multiplier = range === '7d' ? 0.35 : range === '90d' ? 2.4 : 1;
      const count = Math.round(baseline[cat.id] * multiplier) + live;
      return {
        name: cat.shortLabel,
        tickets: count,
        color: cat.chartColor,
      };
    });
  }, [complaints, range]);

  const blockComparison = useMemo(() => {
    const list = getHostelsByGender(hostelGroup);
    return list.map((block, idx) => {
      const liveOpen = complaints.filter(
        (c) =>
          c.hostelBlock === block.name &&
          c.status !== 'resolved' &&
          c.status !== 'verified'
      ).length;
      const liveResolved = complaints.filter(
        (c) =>
          c.hostelBlock === block.name &&
          (c.status === 'resolved' || c.status === 'verified')
      ).length;
      const multiplier = range === '7d' ? 1 : range === '90d' ? 4 : 2;
      return {
        block: block.name,
        open: liveOpen + (idx % 2),
        resolved: liveResolved + (10 + idx * 2) * multiplier,
      };
    });
  }, [complaints, hostelGroup, range]);

  const totalVolume = useMemo(
    () => series.trend.reduce((acc, row) => acc + row.submitted, 0),
    [series]
  );

  const staffRows = useMemo(
    () =>
      staff.map((m) => ({
        ...m,
        activeJobs: staffWorkload[m.id] || 0,
      })),
    [staff, staffWorkload]
  );

  const staffColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Technician',
        sortable: true,
        render: (row) => (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-sky-500 text-xs font-bold text-white">
              {row.initials}
            </div>
            <div>
              <p className="font-bold text-[#0B1530]">{row.name}</p>
              <p className="text-[11px] text-slate-500">{row.roleTitle}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'dutyStatus',
        label: 'Availability',
        sortable: true,
        render: (row) => <DutyStatusBadge dutyStatus={row.dutyStatus} />,
      },
      {
        key: 'activeJobs',
        label: 'Active Queue',
        sortable: true,
        type: 'number',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-[#0B1530] tabular-nums">
            {row.activeJobs}
          </span>
        ),
      },
      {
        key: 'resolvedThisMonth',
        label: 'Resolved (Mo)',
        sortable: true,
        type: 'number',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
            {row.resolvedThisMonth}
          </span>
        ),
      },
      {
        key: 'avgResolutionHours',
        label: 'Avg Time (Hrs)',
        sortable: true,
        type: 'number',
        render: (row) => (
          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
            {row.avgResolutionHours}h
          </span>
        ),
      },
      {
        key: 'rating',
        label: 'Resident Rating',
        sortable: true,
        type: 'number',
        render: (row) => (
          <span className="font-mono text-xs font-bold text-amber-600 tabular-nums">
            ★ {row.rating.toFixed(1)}
          </span>
        ),
      },
    ],
    []
  );

  const handleExport = () => {
    exportCsvReport(
      `woxsen-campusflow-analytics-${range}.csv`,
      complaints.map((c) => ({
        TicketID: c.id,
        HostelBlock: c.hostelBlock,
        Room: c.roomNumber,
        Category: c.category,
        Priority: c.priority,
        Status: c.status,
        CreatedAt: c.createdAt,
        UpdatedAt: c.updatedAt,
      }))
    );
    showToast({
      title: 'CSV report exported',
      description: `Downloaded woxsen-campusflow-analytics-${range}.csv (${complaints.length} records).`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="cf-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:px-6">
        <div>
          <h2 className="text-base font-extrabold text-[#0A1633]">
            Woxsen Hostel Telemetry · {series.label}
          </h2>
          <p className="text-xs text-slate-600">
            Combined volume, category trends, and SLA compliance across Boys & Girls blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-full border border-blue-200 bg-[#EFF5FF] p-1">
            {[
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-bold transition ${
                  range === item.id
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1530]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="cf-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Ticket Volume"
          value={totalVolume}
          sublabel={series.label}
          trend="+6.4% vs prior"
          trendTone="neutral"
          icon={TrendingUp}
          accent="blue"
        />
        <KpiCard
          label="SLA Compliance"
          value={`${series.slaRate}%`}
          sublabel="Target threshold: 90%"
          trend="Above target"
          trendTone="positive"
          icon={ShieldCheck}
          accent="emerald"
        />
        <KpiCard
          label="Avg Resolution"
          value={`${series.avgResolutionHrs}h`}
          sublabel="Submission to fixed"
          trend="-18m faster"
          trendTone="positive"
          icon={Clock}
          accent="sky"
        />
        <KpiCard
          label="Resident Satisfaction"
          value={`${series.satisfaction} / 5`}
          sublabel="Verified student ratings"
          trend="96% positive"
          trendTone="positive"
          icon={Award}
          accent="amber"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="cf-card min-w-0 rounded-3xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0B1530]">
                Submitted vs. Resolved Velocity
              </h3>
              <p className="text-xs text-slate-500">
                Intake volume matched against closed repairs
              </p>
            </div>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>

          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series.trend}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="cfBlueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="cfEmeraldLightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                <XAxis dataKey="period" stroke="#475569" fontSize={12} tickLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} />
                <Tooltip content={<LightChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#cfBlueFill)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#cfEmeraldLightFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cf-card min-w-0 rounded-3xl p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="text-sm font-extrabold text-[#0B1530]">
              Complaints by Trade Category
            </h3>
            <p className="text-xs text-slate-500">
              Distinct category volumes across engineering teams
            </p>
          </div>

          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.28)"
                  horizontal={false}
                />
                <XAxis type="number" stroke="#475569" fontSize={12} tickLine={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#1E293B"
                  fontSize={12}
                  width={90}
                  tickLine={false}
                />
                <Tooltip content={<LightChartTooltip />} />
                <Bar dataKey="tickets" name="Tickets" radius={[0, 8, 8, 0]} barSize={20}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cf-card min-w-0 rounded-3xl p-5 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0B1530]">
                Hostel Block Load Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Open queue vs. resolved repairs by Woxsen hostel
              </p>
            </div>
            <div className="flex rounded-full border border-blue-200 bg-[#EFF5FF] p-1">
              <button
                type="button"
                onClick={() => setHostelGroup('boys')}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  hostelGroup === 'boys'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:text-[#0B1530]'
                }`}
              >
                Boys (5)
              </button>
              <button
                type="button"
                onClick={() => setHostelGroup('girls')}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  hostelGroup === 'girls'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 hover:text-[#0B1530]'
                }`}
              >
                Girls (7)
              </button>
            </div>
          </div>

          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={blockComparison}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                <XAxis dataKey="block" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} />
                <Tooltip content={<LightChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="resolved" name="Resolved" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="open" name="Open Queue" fill="#D97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cf-card min-w-0 rounded-3xl p-5 lg:col-span-6">
          <div className="mb-4">
            <h3 className="text-sm font-extrabold text-[#0B1530]">
              SLA Compliance Trajectory (%)
            </h3>
            <p className="text-xs text-slate-500">
              Percentage of repairs completed within target SLA
            </p>
          </div>

          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={series.trend}
                margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                <XAxis dataKey="period" stroke="#475569" fontSize={12} tickLine={false} />
                <YAxis domain={[80, 100]} stroke="#475569" fontSize={12} tickLine={false} />
                <Tooltip content={<LightChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="slaCompliance"
                  name="SLA Compliance"
                  stroke="#0D9488"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#0D9488', strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section>
        <div className="mb-3">
          <h3 className="text-base font-extrabold text-[#0B1530]">
            Maintenance Technician Leaderboard
          </h3>
          <p className="text-xs text-slate-500">
            Sort by monthly completions, active queue, or resident rating.
          </p>
        </div>

        <SortableTable
          caption="Maintenance technician performance leaderboard"
          columns={staffColumns}
          rows={staffRows}
          initialSortKey="resolvedThisMonth"
          initialDirection="descending"
        />
      </section>
    </div>
  );
}
