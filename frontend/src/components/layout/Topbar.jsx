import { useState } from 'react';
import { Bell, Menu, RotateCcw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { ROLES, UNIVERSITY_META, doesAnnouncementTargetBlock } from '../../data/constants';
import { AnnouncementPriorityBadge } from '../ui/StatusBadge';

export function Topbar({ onOpenMobileNav, greeting, subtitle }) {
  const { user } = useAuth();
  const { resetDemoData, complaints, announcements } = useComplaints();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [quickQuery, setQuickQuery] = useState('');
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const visibleAnnouncements = (announcements || []).filter((item) =>
    user?.role === ROLES.STUDENT
      ? doesAnnouncementTargetBlock(item, user?.hostelBlock)
      : true
  );

  const openAlertsCount = complaints.filter(
    (c) =>
      c.priority === 'emergency' &&
      c.status !== 'resolved' &&
      c.status !== 'verified'
  ).length;

  const handleQuickSearch = (event) => {
    event.preventDefault();
    const target =
      user?.role === ROLES.WARDEN
        ? '/warden/complaints'
        : user?.role === ROLES.STAFF
          ? '/staff'
          : '/student/complaints';
    setMobileSearchOpen(false);
    navigate(`${target}?q=${encodeURIComponent(quickQuery.trim())}`);
  };

  const handleProfileClick = () => {
    if (user?.role === ROLES.STUDENT) {
      navigate('/student/profile');
    } else if (user?.role === ROLES.WARDEN) {
      navigate('/warden');
    } else {
      navigate('/staff');
    }
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-1 pb-5 sm:gap-4">
      {/* Left: Compact Greeting */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex rounded-xl border border-blue-100 bg-white/90 p-2 text-[#0F1E3D] shadow-xs transition hover:bg-white lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold tracking-tight text-[#0F1E3D] sm:text-2xl">
            {greeting}
          </h1>
          <p className="truncate text-xs font-medium text-slate-500">
            {subtitle || UNIVERSITY_META.portalTitle}
          </p>
        </div>
      </div>

      {/* Right: Search pill + Notifications + Avatar */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => setMobileSearchOpen((prev) => !prev)}
          aria-label="Toggle quick search"
          aria-expanded={mobileSearchOpen}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-100/90 bg-white/90 text-slate-600 shadow-xs transition hover:border-blue-300 hover:text-blue-600 sm:hidden"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>

        <form onSubmit={handleQuickSearch} className="relative hidden sm:block">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            aria-label="Search ticket ID or room"
            placeholder="Search ticket or room..."
            className="w-52 rounded-full border border-blue-100/90 bg-white/90 py-2 pr-4 pl-10 text-xs text-[#0F1E3D] shadow-xs transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none lg:w-64"
          />
        </form>

        {/* Notifications bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNoticesOpen((prev) => !prev)}
            aria-label="Toggle notifications"
            aria-expanded={noticesOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-blue-100/90 bg-white/90 text-slate-600 shadow-xs transition hover:border-blue-300 hover:text-blue-600"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {openAlertsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white">
                {openAlertsCount}
              </span>
            )}
          </button>

          {noticesOpen && (
            <div className="cf-card absolute right-0 z-40 mt-2 w-80 rounded-2xl bg-white/95 p-4 shadow-xl shadow-blue-900/15">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-bold tracking-wider text-[#0F1E3D] uppercase">
                  Woxsen Hostel Alerts
                </p>
                <button
                  type="button"
                  onClick={() => setNoticesOpen(false)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Close
                </button>
              </div>
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-0.5">
                {visibleAnnouncements.slice(0, 4).map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-xl border border-blue-100 bg-[#F8FBFF] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0F1E3D]">
                        {notice.title}
                      </span>
                      <AnnouncementPriorityBadge priority={notice.priority} />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {notice.description || notice.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            showToast({
              title: 'Demo dataset restored',
              description: 'Woxsen hostel tickets and schedules reset cleanly.',
              tone: 'info',
            });
          }}
          title="Reset sample data"
          aria-label="Reset sample data"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-100/90 bg-white/90 text-slate-500 shadow-xs transition hover:border-blue-300 hover:text-blue-600"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleProfileClick}
          title="View profile & room settings"
          className="flex items-center gap-2 rounded-full border border-blue-100/90 bg-white/90 py-1 pr-3 pl-1 shadow-xs transition hover:border-blue-300"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-[11px] font-bold text-white">
            {user?.initials}
          </span>
          <span className="hidden text-xs font-semibold text-[#0F1E3D] md:inline">
            {user?.name?.split(' ')[0]}
          </span>
        </button>
      </div>

      {mobileSearchOpen && (
        <form onSubmit={handleQuickSearch} className="relative w-full sm:hidden">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            aria-label="Search ticket ID or room"
            placeholder="Search ticket ID, hostel, or room..."
            autoFocus
            className="w-full rounded-full border border-blue-200 bg-white py-2 pr-16 pl-10 text-xs text-[#0F1E3D] shadow-xs transition placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="cf-btn-primary absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full px-3 py-1 text-[11px] font-bold"
          >
            Find
          </button>
        </form>
      )}
    </header>
  );
}
