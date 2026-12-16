import { Check, Clock, Wrench, UserCheck, ShieldCheck } from 'lucide-react';
import { getStatusMeta } from '../../data/constants';
import { formatDateTime } from '../../utils/formatters';

const STAGES = [
  { key: 'submitted', label: 'Submitted', icon: Clock },
  { key: 'assigned', label: 'Assigned', icon: UserCheck },
  { key: 'in_progress', label: 'In Progress', icon: Wrench },
  { key: 'resolved', label: 'Approval Due', icon: Check },
  { key: 'verified', label: 'Approved', icon: ShieldCheck },
];

export function TimelineStepper({ status, timeline = [], compact = false }) {
  const currentMeta = getStatusMeta(status);
  const currentStep = currentMeta.stepIndex;

  return (
    <div className="space-y-5">
      <div className="cf-surface-teal rounded-2xl p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const completed = idx < currentStep || (status === 'verified' && idx === 4);
            const active = idx === currentStep && status !== 'verified';
            return (
              <div key={stage.key} className="flex items-center gap-2.5 sm:flex-col sm:text-center">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition ${
                    completed
                      ? 'border-emerald-400 bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                      : active
                        ? 'border-teal-500 bg-gradient-to-br from-blue-700 to-teal-500 text-white ring-4 ring-teal-200/80'
                        : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {completed ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold ${
                      completed
                        ? 'text-emerald-900'
                        : active
                          ? 'text-teal-900'
                          : 'text-slate-500'
                    }`}
                  >
                    {stage.label}
                  </p>
                  {active && status === 'awaiting_parts' && (
                    <span className="text-[10px] font-bold text-amber-800">
                      Awaiting Parts
                    </span>
                  )}
                  {active && status === 'resolved' && (
                    <span className="text-[10px] font-bold text-emerald-800">
                      Warden Review
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!compact && (
        <ol className="relative space-y-4 border-l-2 border-teal-200 pl-5">
          {[...timeline].reverse().map((entry, idx) => {
            const isLatest = idx === 0;
            return (
              <li key={entry.id} className="relative">
                <span
                  className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                    isLatest ? 'bg-teal-600' : 'bg-blue-300'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-bold text-[#0A1633]">{entry.label}</p>
                  <time className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                    {formatDateTime(entry.timestamp)}
                  </time>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{entry.note}</p>
                <p className="mt-1 text-[11px] font-semibold text-slate-500">
                  By {entry.actor}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
