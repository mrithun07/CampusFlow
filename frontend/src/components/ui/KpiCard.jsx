export function KpiCard({
  label,
  value,
  sublabel,
  trend,
  trendTone = 'neutral',
  icon: Icon,
  accent = 'blue',
}) {
  const iconToneMap = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200/80',
    sky: 'bg-sky-50 text-sky-600 border-sky-200/80',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
    amber: 'bg-amber-50 text-amber-600 border-amber-200/80',
    red: 'bg-rose-50 text-rose-600 border-rose-200/80',
  };

  const trendToneMap = {
    positive: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <div className="cf-card cf-card-interactive rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {label}
          </p>
          <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0F1E3D] tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              iconToneMap[accent] || iconToneMap.blue
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(sublabel || trend) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
          {sublabel && <span className="text-xs text-slate-500">{sublabel}</span>}
          {trend && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                trendToneMap[trendTone] || trendToneMap.neutral
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
