export function CanvasBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Large abstract sky-blue, teal & ivory decorative shapes */}
      <div className="absolute -top-44 -left-36 h-[32rem] w-[32rem] rounded-full bg-gradient-to-br from-sky-300/45 via-blue-200/35 to-transparent" />
      <div className="absolute -top-24 right-[-7rem] h-[28rem] w-[28rem] rounded-full border border-teal-200/60 bg-gradient-to-bl from-teal-200/35 via-sky-100/45 to-transparent" />
      <div className="absolute top-[38%] -left-24 h-72 w-72 rounded-full border border-sky-300/45 bg-white/35" />
      <div className="absolute right-[10%] -bottom-44 h-[30rem] w-[30rem] rounded-full bg-gradient-to-tl from-blue-300/35 via-teal-100/40 to-transparent" />
      <div className="absolute bottom-[12%] left-[22%] h-56 w-56 rounded-full border border-teal-300/40 bg-teal-50/30" />
    </div>
  );
}
