import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CanvasBackdrop } from '../ui/CanvasBackdrop';
import { useAuth } from '../../hooks/useAuth';

export function AppShell() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const firstName = user?.name?.split(' ')[0] || 'Resident';

  const getHeaderCopy = () => {
    const p = location.pathname;
    if (p.startsWith('/student/submit')) {
      return {
        greeting: 'Raise a Maintenance Request',
        subtitle: `Woxsen University · ${user?.hostelBlock} · Room ${user?.roomNumber}`,
      };
    }
    if (p.startsWith('/student/complaints')) {
      return {
        greeting: 'My Hostel Complaints',
        subtitle: 'Live status timeline, assigned engineers, and verification history.',
      };
    }
    if (p.startsWith('/student/hostel')) {
      return {
        greeting: 'Woxsen Hostel Information',
        subtitle: 'Boys & Girls residence blocks, warden contacts, and SLA standards.',
      };
    }
    if (p.startsWith('/student/notifications')) {
      return {
        greeting: 'Announcements & Notifications',
        subtitle: 'Scheduled maintenance, water/network advisories, and ticket updates.',
      };
    }
    if (p.startsWith('/student/profile')) {
      return {
        greeting: 'Student Profile & Room Settings',
        subtitle: 'Configure your gender category, Woxsen hostel block, floor, and room.',
      };
    }
    if (p.startsWith('/warden/complaints')) {
      return {
        greeting: 'Complaint Management & Assignment',
        subtitle: 'Filter by hostel category and block, prioritize SLA risks, and dispatch staff.',
      };
    }
    if (p.startsWith('/warden/analytics')) {
      return {
        greeting: 'Hostel Maintenance Analytics',
        subtitle: 'Category trends, hostel workloads, and SLA compliance telemetry.',
      };
    }
    if (p.startsWith('/warden')) {
      return {
        greeting: `Good morning, ${user?.name || 'Warden'}`,
        subtitle: 'Woxsen University Hostel Management Control Centre · Boys (5) & Girls (7)',
      };
    }
    if (p.startsWith('/staff')) {
      return {
        greeting: `Hello, ${firstName}!`,
        subtitle: 'Woxsen Campus Engineering · Active Work Queue & Progress',
      };
    }
    return {
      greeting: `Hello, ${firstName}!`,
      subtitle: `Woxsen University · ${user?.hostelBlock} · Room ${user?.roomNumber}`,
    };
  };

  const { greeting, subtitle } = getHeaderCopy();

  return (
    <div className="cf-canvas-bg relative min-h-dvh px-2.5 py-3 text-[#0B1530] sm:px-5 sm:py-5 lg:px-7 lg:py-6">
      <CanvasBackdrop />

      <div className="cf-floating-frame mx-auto flex min-h-[calc(100dvh-3rem)] max-w-[1440px] gap-4 rounded-[28px] p-3 sm:rounded-[34px] sm:p-4 lg:gap-5 lg:p-5">
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col pt-1">
          <Topbar
            onOpenMobileNav={() => setMobileOpen(true)}
            greeting={greeting}
            subtitle={subtitle}
          />

          <main className="flex-1 pb-2">
            <div className="cf-animate-in">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
