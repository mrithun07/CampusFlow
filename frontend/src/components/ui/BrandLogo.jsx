export function BrandLogo({ size = 'md', showTagline = false, showWoxsen = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const titleSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex flex-col gap-2 select-none">
      <div className="inline-flex items-center gap-2.5">
        <div
          className={`${iconSize} relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-600 to-sky-500 shadow-md shadow-blue-600/25 ring-1 ring-white/40`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5 text-white"
            aria-hidden="true"
          >
            <path
              d="M12 3L4 8.2V19a1 1 0 001 1h5.5v-5.5h3V20H19a1 1 0 001-1V8.2L12 3z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              d="M10 9.5l2.2-1.5v3.2l2-1.2"
              stroke="#DBEAFE"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="flex flex-col leading-none">
          <span className={`${titleSize} font-extrabold tracking-tight text-[#0F1E3D]`}>
            Campus<span className="text-blue-600">Flow</span>
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium tracking-wide text-slate-500">
              Hostel Operations
            </span>
          )}
        </div>
      </div>

      {showWoxsen && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 shadow-xs">
          <img
            src="/woxsen-logo.png"
            alt="Woxsen University"
            className="h-6 w-auto object-contain"
          />
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          <span className="text-[10px] font-semibold tracking-wide text-slate-600 uppercase">
            Hostel Portal
          </span>
        </div>
      )}
    </div>
  );
}
