import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, PhoneCall, ShieldCheck } from 'lucide-react';
import { CategoryIconTile, DemoDataBadge } from '../../components/ui/StatusBadge';
import {
  BOYS_HOSTELS,
  GIRLS_HOSTELS,
  MAINTENANCE_CATEGORIES,
  UNIVERSITY_META,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';

export function HostelInfoPage() {
  const { user } = useAuth();
  const [genderTab, setGenderTab] = useState(user?.gender || 'all');

  const visibleBlocks =
    genderTab === 'boys'
      ? BOYS_HOSTELS
      : genderTab === 'girls'
        ? GIRLS_HOSTELS
        : [...BOYS_HOSTELS, ...GIRLS_HOSTELS];

  return (
    <div className="space-y-6">
      <section className="cf-surface-blue rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-300 bg-white px-3 py-1 text-xs font-bold text-blue-900">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {UNIVERSITY_META.name} · {UNIVERSITY_META.campus}
              </span>
              {user?.isDemo && <DemoDataBadge />}
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-[#0A1633]">
              Your Residence: {user?.hostelBlock} · {user?.roomNumber} ({user?.floor})
            </h2>
            <p className="mt-1 text-xs font-medium text-[#1E293B]">
              Official directory of Woxsen University Boys (5) & Girls (7) hostel blocks. Room
              numbers and floors remain freely configurable in your profile.
            </p>
          </div>
          <Link
            to="/student/profile"
            className="cf-btn-primary inline-flex shrink-0 items-center justify-center rounded-full px-5 py-2.5 text-xs font-bold"
          >
            Update Room / Hostel
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-[#0A1633]">
            Woxsen Hostel Blocks ({visibleBlocks.length})
          </h3>
          <div className="flex rounded-full border border-teal-300 bg-white p-1 shadow-xs">
            {[
              { id: 'all', label: 'All (12)' },
              { id: 'boys', label: 'Boys (5)' },
              { id: 'girls', label: 'Girls (7)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGenderTab(tab.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  genderTab === tab.id
                    ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white'
                    : 'text-slate-700 hover:text-[#0A1633]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleBlocks.map((block) => {
            const isCurrent = user?.hostelBlock === block.name;
            return (
              <div
                key={block.id}
                className={`cf-card rounded-3xl p-5 ${
                  isCurrent ? 'border-teal-500 ring-2 ring-teal-500/25' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      block.gender === 'boys'
                        ? 'bg-blue-100 text-blue-950'
                        : 'bg-teal-100 text-teal-950'
                    }`}
                  >
                    {block.gender === 'boys' ? 'Boys Hostel' : 'Girls Hostel'}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-950">
                      Your Block
                    </span>
                  )}
                </div>
                <h4 className="mt-3 text-base font-extrabold text-[#0A1633]">
                  {block.name}
                </h4>

                <div className="mt-4 space-y-1.5 border-t border-blue-100 pt-3 text-xs">
                  <p className="font-semibold text-slate-700">{block.deskLabel}</p>
                  <p className="text-[11px] font-bold text-teal-800">
                    Configurable room & floor assignments
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="cf-card rounded-3xl p-5 lg:col-span-8">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
            <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Maintenance SLA Windows by Category
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {MAINTENANCE_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl border border-blue-200/70 bg-white/95 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <CategoryIconTile category={cat.id} size="sm" />
                  <div>
                    <p className="text-xs font-bold text-[#0A1633]">{cat.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{cat.shortLabel} Desk</p>
                  </div>
                </div>
                <span className="rounded-full border border-teal-300 bg-teal-50 px-3 py-1 font-mono text-xs font-bold text-teal-900">
                  {cat.slaHours}h SLA
                </span>
              </div>
            ))}
          </div>
        </section>

        <aside className="cf-surface-teal rounded-3xl p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0A1633]">
              <PhoneCall className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Campus Support Desks
            </h3>
            <DemoDataBadge />
          </div>
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl border border-blue-200 bg-white/90 p-3.5">
              <p className="font-bold text-[#0A1633]">Hostel Maintenance Desk</p>
              <p className="mt-1 font-medium text-blue-900">
                Route complaints directly via CampusFlow 24×7
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5">
              <p className="font-bold text-rose-950">Emergency Priority Dispatch</p>
              <p className="mt-1 font-semibold text-rose-800">
                2-hour SLA escalation for urgent hazards
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-emerald-950">
              <p className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Resident Safety Policy
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-900">
                Technicians check in with hostel wardens before entering student rooms.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
