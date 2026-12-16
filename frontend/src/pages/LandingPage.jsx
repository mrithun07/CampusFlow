import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { CanvasBackdrop } from '../components/ui/CanvasBackdrop';
import {
  CategoryIconTile,
  DemoDataBadge,
  PriorityBadge,
  StatusBadge,
} from '../components/ui/StatusBadge';
import {
  BOYS_HOSTELS,
  GIRLS_HOSTELS,
  getPrioritySurface,
  ROLE_HOME_ROUTES,
  ROLES,
  UNIVERSITY_META,
} from '../data/constants';
import { useAuth } from '../hooks/useAuth';
import { useComplaints } from '../hooks/useComplaints';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Report in 30 Seconds',
    description:
      'Woxsen residents select their hostel block, trade category, and room details to receive an instant ticket ID.',
    icon: Zap,
    surface: 'cf-surface-amber',
    iconBg: 'bg-amber-600 text-white',
  },
  {
    step: '02',
    title: 'Priority & SLA Assignment',
    description:
      'Wardens filter Boys and Girls blocks, review SLA timers, and dispatch specialist engineers.',
    icon: ShieldCheck,
    surface: 'cf-surface-blue',
    iconBg: 'bg-blue-700 text-white',
  },
  {
    step: '03',
    title: 'Field Execution & Parts Log',
    description:
      'Maintenance staff acknowledge room tasks, log parts replaced, and post completion updates.',
    icon: Wrench,
    surface: 'cf-surface-teal',
    iconBg: 'bg-teal-600 text-white',
  },
  {
    step: '04',
    title: 'Resident Sign-Off & Insights',
    description:
      'Students verify repair quality before closure while wardens track campus-wide SLA compliance.',
    icon: BarChart3,
    surface: 'cf-surface-emerald',
    iconBg: 'bg-emerald-600 text-white',
  },
];

export function LandingPage() {
  const { user, switchDemoRole } = useAuth();
  const { complaints } = useComplaints();
  const navigate = useNavigate();
  const [hostelTab, setHostelTab] = useState('boys');

  const liveTickets = complaints.slice(0, 3);
  const displayedHostels = hostelTab === 'boys' ? BOYS_HOSTELS : GIRLS_HOSTELS;

  const handlePortalLaunch = (role) => {
    switchDemoRole(role);
    navigate(ROLE_HOME_ROUTES[role]);
  };

  return (
    <div className="cf-canvas-bg relative min-h-dvh px-3 py-4 text-[#0A1633] sm:px-6 sm:py-6 lg:px-8">
      <CanvasBackdrop />

      <div className="cf-floating-frame mx-auto max-w-[1380px] rounded-[32px] p-4 sm:p-6 lg:p-8">
        <header className="cf-card flex items-center justify-between gap-4 rounded-2xl px-5 py-3.5">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="hidden h-6 w-px bg-slate-300 sm:block" aria-hidden="true" />
            <img
              src="/woxsen-logo.png"
              alt="Woxsen University"
              className="hidden h-7 w-auto object-contain sm:block"
            />
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-7 text-sm font-bold whitespace-nowrap text-[#1E293B] lg:flex"
          >
            <a href="#portals" className="transition hover:text-teal-700">
              Role Portals
            </a>
            <a href="#workflow" className="transition hover:text-teal-700">
              Workflow
            </a>
            <a href="#hostels" className="transition hover:text-teal-700">
              Hostel Blocks
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            {user ? (
              <Link
                to={ROLE_HOME_ROUTES[user.role]}
                className="cf-btn-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold sm:text-sm"
              >
                Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-teal-300 bg-white px-4 py-2 text-xs font-bold text-[#0A1633] transition hover:border-teal-500 hover:text-teal-800 sm:text-sm"
                >
                  Student Login
                </Link>
                <button
                  type="button"
                  onClick={() => handlePortalLaunch(ROLES.WARDEN)}
                  className="cf-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold sm:text-sm"
                >
                  Live Demo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </header>

        <main className="mt-8 space-y-12">
          <section className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-950">
                <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                {UNIVERSITY_META.name} · {UNIVERSITY_META.campus}
              </div>

              <h1 className="mt-5 text-4xl leading-[1.12] font-extrabold tracking-tight text-[#0A1633] sm:text-5xl">
                Smart Hostel Maintenance for{' '}
                <span className="bg-gradient-to-r from-blue-800 via-sky-600 to-teal-600 bg-clip-text text-transparent">
                  Woxsen University.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#1E293B]">
                CampusFlow connects Boys & Girls hostel residents, wardens, and campus
                engineers in one luminous workspace—streamlining ticket intake, dispatch,
                and verified room repairs.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="cf-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                >
                  Student Login & Registration
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => handlePortalLaunch(ROLES.STUDENT)}
                  className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-white px-5 py-3 text-sm font-bold text-[#0A1633] shadow-xs transition hover:border-teal-500 hover:text-teal-800"
                >
                  Preview Student Hub
                </button>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-teal-200/70 pt-6">
                <div>
                  <p className="font-mono text-2xl font-extrabold text-blue-800 tabular-nums">
                    12
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-600">
                    Hostel Blocks (5B / 7G)
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-extrabold text-teal-700 tabular-nums">
                    94.2%
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-600">SLA Target (Demo)</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
                    4.8/5
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-600">
                    Quality Score (Demo)
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="cf-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/70 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div>
                      <p className="text-xs font-extrabold tracking-wider text-blue-900 uppercase">
                        Live Woxsen Hostel Feed
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Priority-coded maintenance tickets across campus blocks
                      </p>
                    </div>
                  </div>
                  <DemoDataBadge label="Sample Demo Feed" />
                </div>

                <div className="mt-4 space-y-3">
                  {liveTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className={`flex items-start gap-3 rounded-2xl border p-4 shadow-xs transition ${getPrioritySurface(
                        ticket.priority
                      )}`}
                    >
                      <CategoryIconTile category={ticket.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-blue-800">
                            {ticket.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={ticket.priority} />
                            <StatusBadge status={ticket.status} />
                          </div>
                        </div>
                        <p className="mt-1.5 text-sm font-bold text-[#0A1633]">
                          {ticket.title}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                          <span className="font-bold text-teal-900">
                            {ticket.hostelBlock} · {ticket.roomNumber}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Clock className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                            {ticket.preferredSlot}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id="portals">
            <div className="mb-5">
              <p className="text-xs font-extrabold tracking-wider text-teal-700 uppercase">
                Role Workspaces
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1633]">
                Designed for every Woxsen hostel stakeholder
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="cf-surface-blue cf-card-interactive flex flex-col rounded-3xl p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-blue-600 text-white shadow-md shadow-sky-500/25">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0A1633]">Student Portal</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#1E293B]">
                  Register with your Boys or Girls hostel block, submit room tickets in seconds,
                  and verify completed work.
                </p>
                <button
                  type="button"
                  onClick={() => handlePortalLaunch(ROLES.STUDENT)}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-blue-800 shadow-xs ring-1 ring-blue-300 transition hover:bg-blue-700 hover:text-white"
                >
                  Open Student Hub
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="cf-surface-teal cf-card-interactive flex flex-col rounded-3xl p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-teal-500 text-white shadow-md shadow-teal-600/30">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0A1633]">Warden Cockpit</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#1E293B]">
                  Filter by Boys/Girls hostel blocks, approve pending tickets, assign
                  technicians, and inspect SLA analytics.
                </p>
                <button
                  type="button"
                  onClick={() => handlePortalLaunch(ROLES.WARDEN)}
                  className="cf-btn-primary mt-5 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold"
                >
                  Open Warden Cockpit
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="cf-surface-emerald cf-card-interactive flex flex-col rounded-3xl p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/25">
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0A1633]">
                  Maintenance Staff Hub
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#1E293B]">
                  Manage assigned tasks, view priority alerts, update live work progress, and
                  post completion logs.
                </p>
                <button
                  type="button"
                  onClick={() => handlePortalLaunch(ROLES.STAFF)}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-emerald-900 shadow-xs ring-1 ring-emerald-300 transition hover:bg-emerald-600 hover:text-white"
                >
                  Open Staff Queue
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <section id="workflow">
            <div className="mb-5">
              <p className="text-xs font-extrabold tracking-wider text-teal-700 uppercase">
                How It Works
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1633]">
                Closed-loop hostel maintenance
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className={`${item.surface} rounded-2xl p-5`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-extrabold text-[#0A1633]">
                        STEP {item.step}
                      </span>
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs ${item.iconBg}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-extrabold text-[#0A1633]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#1E293B]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="hostels">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-wider text-teal-700 uppercase">
                  Woxsen University Residences
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A1633]">
                  Official Boys & Girls Hostel Blocks
                </h2>
              </div>

              <div className="flex rounded-full border border-teal-300 bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setHostelTab('boys')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    hostelTab === 'boys'
                      ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white'
                      : 'text-slate-700 hover:text-[#0A1633]'
                  }`}
                >
                  Boys Hostels (5)
                </button>
                <button
                  type="button"
                  onClick={() => setHostelTab('girls')}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    hostelTab === 'girls'
                      ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white'
                      : 'text-slate-700 hover:text-[#0A1633]'
                  }`}
                >
                  Girls Hostels (7)
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {displayedHostels.map((block) => (
                <div key={block.id} className="cf-card rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        block.gender === 'boys'
                          ? 'bg-blue-100 text-blue-950'
                          : 'bg-teal-100 text-teal-950'
                      }`}
                    >
                      {block.gender === 'boys' ? 'Boys Hostel' : 'Girls Hostel'}
                    </span>
                    <Building2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-[#0A1633]">
                    {block.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    {block.deskLabel}
                  </p>
                  <p className="mt-3 border-t border-blue-100 pt-2.5 text-[11px] font-bold text-emerald-800">
                    Configurable rooms & floors
                  </p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-teal-200/70 pt-6 text-xs font-medium text-slate-600 sm:flex-row">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>· {UNIVERSITY_META.name}</span>
          </div>
          <p>CampusFlow Hostel Maintenance System · {UNIVERSITY_META.campus}</p>
        </footer>
      </div>
    </div>
  );
}
