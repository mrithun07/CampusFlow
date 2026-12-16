import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ComplaintProvider } from './context/ComplaintContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ROLES } from './data/constants';

const StudentDashboard = lazy(() =>
  import('./pages/student/StudentDashboard').then((m) => ({
    default: m.StudentDashboard,
  }))
);
const SubmitComplaintPage = lazy(() =>
  import('./pages/student/SubmitComplaintPage').then((m) => ({
    default: m.SubmitComplaintPage,
  }))
);
const ComplaintTrackingPage = lazy(() =>
  import('./pages/student/ComplaintTrackingPage').then((m) => ({
    default: m.ComplaintTrackingPage,
  }))
);
const HostelInfoPage = lazy(() =>
  import('./pages/student/HostelInfoPage').then((m) => ({
    default: m.HostelInfoPage,
  }))
);
const NotificationsPage = lazy(() =>
  import('./pages/student/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/student/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);
const WardenDashboard = lazy(() =>
  import('./pages/warden/WardenDashboard').then((m) => ({
    default: m.WardenDashboard,
  }))
);
const ComplaintManagementPage = lazy(() =>
  import('./pages/warden/ComplaintManagementPage').then((m) => ({
    default: m.ComplaintManagementPage,
  }))
);
const AnalyticsDashboardPage = lazy(() =>
  import('./pages/warden/AnalyticsDashboardPage').then((m) => ({
    default: m.AnalyticsDashboardPage,
  }))
);
const StaffDashboardPage = lazy(() =>
  import('./pages/staff/StaffDashboardPage').then((m) => ({
    default: m.StaffDashboardPage,
  }))
);

function RouteLoadingFallback({ label = 'Loading Woxsen CampusFlow portal...' }) {
  return (
    <div className="cf-card flex h-64 items-center justify-center rounded-3xl text-sm font-semibold text-slate-600">
      {label}
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ComplaintProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Student Portal */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route
                  index
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <StudentDashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="submit"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <SubmitComplaintPage />
                    </Suspense>
                  }
                />
                <Route
                  path="complaints"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ComplaintTrackingPage />
                    </Suspense>
                  }
                />
                <Route
                  path="complaints/:id"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ComplaintTrackingPage />
                    </Suspense>
                  }
                />
                <Route
                  path="hostel"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <HostelInfoPage />
                    </Suspense>
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <NotificationsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ProfilePage />
                    </Suspense>
                  }
                />
              </Route>

              {/* Warden / Admin Control Centre Portal */}
              <Route
                path="/warden"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.WARDEN]}>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route
                  index
                  element={
                    <Suspense
                      fallback={
                        <RouteLoadingFallback label="Loading Woxsen Warden Control Centre..." />
                      }
                    >
                      <WardenDashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="complaints"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ComplaintManagementPage />
                    </Suspense>
                  }
                />
                <Route
                  path="analytics"
                  element={
                    <Suspense
                      fallback={
                        <RouteLoadingFallback label="Loading Woxsen maintenance analytics..." />
                      }
                    >
                      <AnalyticsDashboardPage />
                    </Suspense>
                  }
                />
              </Route>

              {/* Maintenance Staff Portal */}
              <Route
                path="/staff"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.STAFF]}>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route
                  index
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <StaffDashboardPage />
                    </Suspense>
                  }
                />
              </Route>

              <Route path="/dashboard" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </ComplaintProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
