import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { CanvasBackdrop } from '../components/ui/CanvasBackdrop';
import { DemoDataBadge } from '../components/ui/StatusBadge';
import {
  getHostelsByGender,
  HOSTEL_GENDERS,
  ROLE_HOME_ROUTES,
  ROLES,
  UNIVERSITY_META,
} from '../data/constants';
import { DEMO_USERS } from '../data/seedData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const PORTAL_TABS = [
  {
    id: ROLES.STUDENT,
    label: 'Student',
    icon: User,
    hint: 'Demo ID: DEMO-STU-01 or student.demo@woxsen.edu.in',
    placeholder: 'student.demo@woxsen.edu.in',
  },
  {
    id: ROLES.WARDEN,
    label: 'Warden / Admin',
    icon: ShieldCheck,
    hint: 'Demo ID: DEMO-WRD-01 or warden.demo@woxsen.edu.in',
    placeholder: 'warden.demo@woxsen.edu.in',
  },
  {
    id: ROLES.STAFF,
    label: 'Maint. Staff',
    icon: Wrench,
    hint: 'Demo ID: DEMO-TECH-01 or electrical.demo@woxsen.edu.in',
    placeholder: 'electrical.demo@woxsen.edu.in',
  },
];

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role');
  const validRole = Object.values(ROLES).includes(initialRole)
    ? initialRole
    : ROLES.STUDENT;

  const [activeRole, setActiveRole] = useState(validRole);
  const [studentMode, setStudentMode] = useState('login');
  const [identifier, setIdentifier] = useState(DEMO_USERS[validRole].email);
  const [password, setPassword] = useState('Demo@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regGender, setRegGender] = useState('boys');
  const [regHostel, setRegHostel] = useState(getHostelsByGender('boys')[0].name);
  const [regFloor, setRegFloor] = useState('');
  const [regRoom, setRegRoom] = useState('');

  const { login, registerStudent, switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTab = PORTAL_TABS.find((t) => t.id === activeRole) || PORTAL_TABS[0];
  const filteredRegHostels = getHostelsByGender(regGender);

  const handleRoleTab = (roleId) => {
    setActiveRole(roleId);
    setStudentMode('login');
    setIdentifier(DEMO_USERS[roleId].email);
    setPassword('Demo@2026');
    setFormError('');
  };

  const handleGenderChange = (nextGender) => {
    setRegGender(nextGender);
    const validList = getHostelsByGender(nextGender);
    setRegHostel(validList[0]?.name || '');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    try {
      if (activeRole === ROLES.STUDENT && studentMode === 'register') {
        const createdUser = registerStudent({
          name: regName,
          email: regEmail,
          password: regPassword,
          gender: regGender,
          hostelBlock: regHostel,
          roomNumber: regRoom,
          floor: regFloor,
        });
        showToast({
          title: `Account created for ${createdUser.name}`,
          description: `Registered to ${createdUser.hostelBlock} · Room ${createdUser.roomNumber}.`,
        });
        navigate('/student', { replace: true });
        return;
      }

      const signedIn = login({
        identifier,
        password,
        role: activeRole,
      });
      showToast({
        title: `Welcome, ${signedIn.name}`,
        description: `Signed in to Woxsen ${activeRole} portal.`,
      });
      const from = location.state?.from;
      const destination =
        from && from.startsWith(`/${activeRole}`)
          ? from
          : ROLE_HOME_ROUTES[activeRole];
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(error.message || 'Unable to continue. Please check your details.');
    }
  };

  const handleInstantDemo = (roleId) => {
    const demoUser = switchDemoRole(roleId);
    showToast({
      title: `Signed in as ${demoUser.name}`,
      description: `Previewing Woxsen ${roleId.toUpperCase()} demo portal.`,
      tone: 'info',
    });
    navigate(ROLE_HOME_ROUTES[roleId], { replace: true });
  };

  return (
    <div className="cf-canvas-bg relative flex min-h-dvh flex-col px-3 py-5 text-[#0A1633] sm:px-6">
      <CanvasBackdrop />

      <div className="cf-floating-frame mx-auto flex w-full max-w-6xl flex-1 flex-col rounded-[32px] p-5 sm:p-8">
        <div className="flex items-center justify-between gap-4 border-b border-teal-200/70 pb-5">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="hidden h-6 w-px bg-slate-300 sm:block" aria-hidden="true" />
            <img
              src="/woxsen-logo.png"
              alt="Woxsen University"
              className="hidden h-7 w-auto object-contain sm:block"
            />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-white px-4 py-2 text-xs font-bold text-[#0A1633] transition hover:border-teal-500 hover:text-teal-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <main className="grid flex-1 items-center gap-8 pt-6 lg:grid-cols-12">
          <div className="cf-surface-teal hidden flex-col justify-between rounded-3xl p-8 lg:col-span-5 lg:flex lg:h-full">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-300 bg-white px-3 py-1 text-xs font-bold text-teal-900">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                {UNIVERSITY_META.name}
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0A1633]">
                Hostel Maintenance & Resident Portal
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#1E293B]">
                Report room repairs, track engineering dispatches live, and verify completion
                across all Woxsen Boys and Girls hostel blocks.
              </p>

              <div className="mt-8 space-y-3">
                <div className="cf-surface-blue rounded-2xl p-4">
                  <p className="text-xs font-extrabold text-blue-950">Boys Hostels (5)</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-blue-900">
                    B-Block · Tower 1 · Tower 2 · Tower 3 · Tower 5
                  </p>
                </div>
                <div className="cf-surface-emerald rounded-2xl p-4">
                  <p className="text-xs font-extrabold text-emerald-950">Girls Hostels (7)</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-emerald-900">
                    A-Block · C-Block · D-Block · E-Block · F-Block · Tower 4 · Tower 6
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-teal-200 pt-5">
              <img
                src="/woxsen-logo.png"
                alt="Woxsen University Logo"
                className="h-8 w-auto object-contain"
              />
              <span className="text-xs font-bold text-slate-700">
                {UNIVERSITY_META.campus}
              </span>
            </div>
          </div>

          <div className="cf-card rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0A1633]">
                  {activeRole === ROLES.STUDENT
                    ? studentMode === 'register'
                      ? 'Student Hostel Registration'
                      : 'Student Portal Login'
                    : activeRole === ROLES.WARDEN
                      ? 'Warden / Admin Sign In'
                      : 'Maintenance Staff Sign In'}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Sign in with demo credentials or register with your Woxsen hostel block.
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-teal-500 text-white shadow-sm">
                {studentMode === 'register' ? (
                  <UserPlus className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Portal Role"
              className="mt-5 grid grid-cols-3 gap-1.5 rounded-2xl border border-blue-200 bg-[#EFF6FF] p-1.5"
            >
              {PORTAL_TABS.map((tab) => {
                const Icon = tab.icon;
                const selected = activeRole === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleRoleTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      selected
                        ? 'bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white/80 hover:text-[#0A1633]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeRole === ROLES.STUDENT && (
              <div className="mt-4 flex items-center gap-2 border-b border-blue-100 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('login');
                    setFormError('');
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    studentMode === 'login'
                      ? 'bg-teal-100 text-teal-950 ring-1 ring-teal-300'
                      : 'text-slate-600 hover:text-[#0A1633]'
                  }`}
                >
                  Demo / Existing Student Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('register');
                    setFormError('');
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    studentMode === 'register'
                      ? 'bg-teal-100 text-teal-950 ring-1 ring-teal-300'
                      : 'text-slate-600 hover:text-[#0A1633]'
                  }`}
                >
                  New Student Registration
                </button>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                {formError}
              </div>
            )}

            {activeRole === ROLES.STUDENT && studentMode === 'register' ? (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="mb-1 block text-xs font-bold text-[#0A1633]"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      minLength={2}
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter your full name"
                      className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="mb-1 block text-xs font-bold text-[#0A1633]"
                    >
                      Woxsen Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@woxsen.edu.in"
                      className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[#0A1633]">
                      Gender / Hostel Category
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {HOSTEL_GENDERS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleGenderChange(g.id)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            regGender === g.id
                              ? 'border-teal-600 bg-teal-100 text-teal-950'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-teal-500'
                          }`}
                        >
                          {g.id === 'boys' ? 'Boys' : 'Girls'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-hostel"
                      className="mb-1.5 block text-xs font-bold text-[#0A1633]"
                    >
                      Hostel Block ({regGender === 'boys' ? '5 Boys' : '7 Girls'})
                    </label>
                    <select
                      id="reg-hostel"
                      value={regHostel}
                      onChange={(e) => setRegHostel(e.target.value)}
                      className="cf-input w-full rounded-xl px-3.5 py-2 text-sm font-bold"
                    >
                      {filteredRegHostels.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="reg-room"
                      className="mb-1 block text-xs font-bold text-[#0A1633]"
                    >
                      Room Number
                    </label>
                    <input
                      id="reg-room"
                      type="text"
                      required
                      minLength={1}
                      value={regRoom}
                      onChange={(e) => setRegRoom(e.target.value)}
                      placeholder="Enter room no."
                      className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-floor"
                      className="mb-1 block text-xs font-bold text-[#0A1633]"
                    >
                      Floor
                    </label>
                    <input
                      id="reg-floor"
                      type="text"
                      required
                      minLength={1}
                      value={regFloor}
                      onChange={(e) => setRegFloor(e.target.value)}
                      placeholder="Enter floor"
                      className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-pass"
                      className="mb-1 block text-xs font-bold text-[#0A1633]"
                    >
                      Password
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      required
                      minLength={4}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 4 chars"
                      className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="cf-btn-primary flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
                >
                  Create Student Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="block text-sm font-bold text-[#0A1633]"
                  >
                    Woxsen ID or University Email
                  </label>
                  <span id="identifier-hint" className="mt-0.5 mb-1.5 block text-xs text-slate-600">
                    {currentTab.hint}
                  </span>
                  <input
                    id="login-identifier"
                    name="identifier"
                    type="text"
                    required
                    minLength={3}
                    autoComplete="username"
                    aria-describedby="identifier-hint"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={currentTab.placeholder}
                    className="cf-input w-full rounded-xl px-4 py-3 text-sm"
                  />
                  <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Enter a valid Woxsen ID or email address.
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-bold text-[#0A1633]"
                  >
                    Password
                  </label>
                  <span id="password-hint" className="mt-0.5 mb-1.5 block text-xs text-slate-600">
                    Minimum 4 characters for preview sign-in.
                  </span>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      autoComplete="current-password"
                      aria-describedby="password-hint"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="cf-input w-full rounded-xl py-3 pr-11 pl-4 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-600 transition hover:text-[#0A1633]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Password must be at least 4 characters.
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#1E293B]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    Keep session active on this device
                  </label>
                  <span className="font-bold text-teal-800">Woxsen SSO Ready</span>
                </div>

                <button
                  type="submit"
                  className="cf-btn-primary flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
                >
                  Sign In to {currentTab.label} Portal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}

            <div className="mt-7 border-t border-teal-200/70 pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold tracking-wider text-slate-700 uppercase">
                  1-Click Demo Role Access
                </p>
                <DemoDataBadge />
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleInstantDemo(ROLES.STUDENT)}
                  className="cf-surface-blue rounded-2xl px-3.5 py-2.5 text-left transition hover:border-blue-500"
                >
                  <p className="text-xs font-extrabold text-[#0A1633]">Demo Student</p>
                  <p className="mt-0.5 text-[11px] font-bold text-blue-800">
                    Tower 1 · Configurable
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleInstantDemo(ROLES.WARDEN)}
                  className="cf-surface-teal rounded-2xl px-3.5 py-2.5 text-left transition hover:border-teal-500"
                >
                  <p className="text-xs font-extrabold text-[#0A1633]">Hostel Warden</p>
                  <p className="mt-0.5 text-[11px] font-bold text-teal-800">
                    All 12 Blocks (Demo)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleInstantDemo(ROLES.STAFF)}
                  className="cf-surface-emerald rounded-2xl px-3.5 py-2.5 text-left transition hover:border-emerald-500"
                >
                  <p className="text-xs font-extrabold text-[#0A1633]">Maint. Technician</p>
                  <p className="mt-0.5 text-[11px] font-bold text-emerald-800">
                    Electrical (Demo)
                  </p>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
