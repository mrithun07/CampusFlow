import { createPortal } from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  UserCircle2,
  Wrench,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ROLE_HOME_ROUTES, ROLES } from '../../data/constants';

const NAV_BY_ROLE = {
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/student/complaints', label: 'My Complaints', icon: Compass },
    { to: '/student/submit', label: 'Raise Complaint', icon: PlusCircle },
    { to: '/student/hostel', label: 'Hostel Information', icon: Building2 },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
    { to: '/student/profile', label: 'Profile', icon: UserCircle2 },
  ],
  [ROLES.WARDEN]: [
    { to: '/warden', label: 'Control Centre', icon: LayoutDashboard, end: true },
    { to: '/warden/complaints', label: 'All Complaints', icon: ClipboardList },
    { to: '/warden/analytics', label: 'Analytics', icon: BarChart3 },
  ],
  [ROLES.STAFF]: [
    { to: '/staff', label: 'Work Orders', icon: Wrench, end: true },
  ],
};

const ROLE_SWITCH_ITEMS = [
  { role: ROLES.STUDENT, label: 'Student' },
  { role: ROLES.WARDEN, label: 'Warden' },
  { role: ROLES.STAFF, label: 'Staff' },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, switchDemoRole, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!user) return null;
  const navItems = NAV_BY_ROLE[user.role] || NAV_BY_ROLE[ROLES.STUDENT];

  const handleRoleSwitch = (nextRole) => {
    const switched = switchDemoRole(nextRole);
    onCloseMobile?.();
    navigate(ROLE_HOME_ROUTES[nextRole]);
    showToast({
      title: `Switched to ${switched.name}`,
      description: `Viewing ${nextRole.toUpperCase()} demo portal at Woxsen University.`,
      tone: 'info',
    });
  };

  const handleLogout = () => {
    logout();
    onCloseMobile?.();
    navigate('/login');
  };

  const sidebarContent = (isMobile = false) => (
    <div className="cf-glass-sidebar flex h-full flex-col justify-between overflow-y-auto rounded-[24px] p-4">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <BrandLogo size="sm" showWoxsen />
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-xl p-1.5 text-slate-600 hover:bg-teal-50 hover:text-[#0A1633]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Portal navigation" className="mt-1 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-bold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-700 via-sky-600 to-teal-500 text-white shadow-md shadow-teal-600/20'
                      : 'text-[#1E293B] hover:bg-teal-50/80 hover:text-blue-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-gradient-to-br from-blue-100 to-teal-100 text-teal-800 group-hover:from-blue-200 group-hover:to-teal-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-teal-200/70 pt-3">
        <div className="cf-surface-teal flex items-center gap-2.5 rounded-2xl p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-teal-500 text-xs font-bold text-white shadow-sm">
            {user.initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-[#0A1633]">{user.name}</p>
            <p className="truncate text-[11px] font-bold text-teal-800">
              {user.hostelBlock} · {user.roomNumber}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] p-1">
          <div className="grid grid-cols-3 gap-1">
            {ROLE_SWITCH_ITEMS.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => handleRoleSwitch(item.role)}
                className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                  user.role === item.role
                    ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white hover:text-[#0A1633]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-rose-50 hover:text-rose-800"
        >
          <LogOut className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[244px] shrink-0 lg:block">
        <div className="sticky top-6 h-[calc(100dvh-5.5rem)] max-h-[820px] min-h-[600px]">
          {sidebarContent(false)}
        </div>
      </aside>

      {mobileOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-[#0A1633]/35 backdrop-blur-xs"
              onClick={onCloseMobile}
            />
            <div className="fixed top-3 bottom-3 left-3 w-72 max-w-[calc(100vw-1.5rem)]">
              {sidebarContent(true)}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
