export const ROLES = {
  STUDENT: 'student',
  WARDEN: 'warden',
  STAFF: 'staff',
};

export const ROLE_HOME_ROUTES = {
  [ROLES.STUDENT]: '/student',
  [ROLES.WARDEN]: '/warden',
  [ROLES.STAFF]: '/staff',
};

export const UNIVERSITY_META = {
  name: 'Woxsen University',
  campus: 'Kamkole Campus, Hyderabad',
  portalTitle: 'Woxsen Hostel Residence Portal',
};

export const HOSTEL_GENDERS = [
  { id: 'boys', label: 'Boys Hostel' },
  { id: 'girls', label: 'Girls Hostel' },
];

export const BOYS_HOSTELS = [
  { id: 'b-block', name: 'B-Block', code: 'B-Block', gender: 'boys', deskLabel: 'Boys Hostel Warden Desk' },
  { id: 'tower-1', name: 'Tower 1', code: 'Tower 1', gender: 'boys', deskLabel: 'Boys Hostel Warden Desk' },
  { id: 'tower-2', name: 'Tower 2', code: 'Tower 2', gender: 'boys', deskLabel: 'Boys Hostel Warden Desk' },
  { id: 'tower-3', name: 'Tower 3', code: 'Tower 3', gender: 'boys', deskLabel: 'Boys Hostel Warden Desk' },
  { id: 'tower-5', name: 'Tower 5', code: 'Tower 5', gender: 'boys', deskLabel: 'Boys Hostel Warden Desk' },
];

export const GIRLS_HOSTELS = [
  { id: 'a-block', name: 'A-Block', code: 'A-Block', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'c-block', name: 'C-Block', code: 'C-Block', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'd-block', name: 'D-Block', code: 'D-Block', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'e-block', name: 'E-Block', code: 'E-Block', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'f-block', name: 'F-Block', code: 'F-Block', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'tower-4', name: 'Tower 4', code: 'Tower 4', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
  { id: 'tower-6', name: 'Tower 6', code: 'Tower 6', gender: 'girls', deskLabel: 'Girls Hostel Warden Desk' },
];

export const HOSTEL_BLOCKS = [...BOYS_HOSTELS, ...GIRLS_HOSTELS];

export function getHostelsByGender(gender) {
  if (gender === 'boys') return BOYS_HOSTELS;
  if (gender === 'girls') return GIRLS_HOSTELS;
  return HOSTEL_BLOCKS;
}

export function getGenderForHostel(hostelName) {
  const found = HOSTEL_BLOCKS.find((b) => b.name === hostelName);
  return found ? found.gender : 'boys';
}

export const MAINTENANCE_CATEGORIES = [
  {
    id: 'electrical',
    label: 'Electrical & Lighting',
    shortLabel: 'Electrical',
    slaHours: 8,
    description: 'Switches, ceiling fans, MCB trips, corridor lights, power sockets',
    accent: 'text-amber-950 bg-amber-100 border-amber-300',
    iconTile: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/30',
    barColor: 'from-amber-500 to-orange-400',
    chartColor: '#D97706',
  },
  {
    id: 'plumbing',
    label: 'Plumbing & Water',
    shortLabel: 'Plumbing',
    slaHours: 6,
    description: 'Leaking taps, blocked drains, overhead tanks, geysers, flush valves',
    accent: 'text-sky-950 bg-sky-100 border-sky-300',
    iconTile: 'bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-sky-500/30',
    barColor: 'from-sky-600 to-cyan-400',
    chartColor: '#0284C7',
  },
  {
    id: 'network',
    label: 'Wi-Fi & Network',
    shortLabel: 'Wi-Fi / LAN',
    slaHours: 12,
    description: 'Access point drops, LAN port dead, slow hostel subnet speeds',
    accent: 'text-blue-950 bg-blue-100 border-blue-300',
    iconTile: 'bg-gradient-to-br from-blue-700 to-indigo-600 text-white shadow-blue-600/30',
    barColor: 'from-blue-700 to-blue-500',
    chartColor: '#1D4ED8',
  },
  {
    id: 'carpentry',
    label: 'Carpentry & Furniture',
    shortLabel: 'Carpentry',
    slaHours: 24,
    description: 'Door hinges, window latches, study desks, almirah locks, bed frames',
    accent: 'text-orange-950 bg-orange-100 border-orange-300',
    iconTile: 'bg-gradient-to-br from-orange-600 to-amber-500 text-white shadow-orange-500/30',
    barColor: 'from-orange-500 to-amber-400',
    chartColor: '#EA580C',
  },
  {
    id: 'hvac',
    label: 'AC, Fans & Ventilation',
    shortLabel: 'HVAC / Cooling',
    slaHours: 12,
    description: 'Common room AC, exhaust fans, desert coolers, thermostatic noise',
    accent: 'text-teal-950 bg-teal-100 border-teal-300',
    iconTile: 'bg-gradient-to-br from-teal-600 to-cyan-500 text-white shadow-teal-500/30',
    barColor: 'from-teal-600 to-cyan-400',
    chartColor: '#0D9488',
  },
  {
    id: 'housekeeping',
    label: 'Sanitation & Common Areas',
    shortLabel: 'Housekeeping',
    slaHours: 10,
    description: 'Corridor cleaning, pest control, water dispenser sanitation, waste bins',
    accent: 'text-emerald-950 bg-emerald-100 border-emerald-300',
    iconTile: 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-emerald-500/30',
    barColor: 'from-emerald-600 to-teal-400',
    chartColor: '#059669',
  },
];

export const COMPLAINT_STATUSES = {
  submitted: {
    id: 'submitted',
    label: 'Submitted',
    badgeClass: 'bg-sky-100 text-sky-950 border-sky-300',
    dotClass: 'bg-sky-600',
    stepIndex: 0,
  },
  assigned: {
    id: 'assigned',
    label: 'Assigned',
    badgeClass: 'bg-blue-100 text-blue-950 border-blue-300',
    dotClass: 'bg-blue-700',
    stepIndex: 1,
  },
  in_progress: {
    id: 'in_progress',
    label: 'In Progress',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    dotClass: 'bg-amber-600',
    stepIndex: 2,
  },
  awaiting_parts: {
    id: 'awaiting_parts',
    label: 'Awaiting Parts',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300',
    dotClass: 'bg-orange-600',
    stepIndex: 2,
  },
  resolved: {
    id: 'resolved',
    label: 'Resolved',
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300',
    dotClass: 'bg-emerald-600',
    stepIndex: 3,
  },
  verified: {
    id: 'verified',
    label: 'Verified',
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-300',
    dotClass: 'bg-teal-600',
    stepIndex: 4,
  },
};

export const PRIORITY_CONFIG = {
  low: {
    id: 'low',
    label: 'Low',
    slaHours: 48,
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-300',
    cardSurface:
      'border-l-4 border-l-teal-600 border-teal-200/80 bg-gradient-to-r from-[#F0FDFA] via-white to-[#F4F9FF]',
  },
  medium: {
    id: 'medium',
    label: 'Normal',
    slaHours: 24,
    badgeClass: 'bg-sky-100 text-sky-950 border-sky-300',
    cardSurface:
      'border-l-4 border-l-blue-600 border-blue-200/85 bg-gradient-to-r from-[#EFF6FF] via-white to-[#F0FDFA]',
  },
  high: {
    id: 'high',
    label: 'High',
    slaHours: 8,
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-400',
    cardSurface:
      'border-l-4 border-l-amber-500 border-amber-300/85 bg-gradient-to-r from-amber-50/95 via-white to-orange-50/55',
  },
  emergency: {
    id: 'emergency',
    label: 'Emergency',
    slaHours: 2,
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-400',
    cardSurface:
      'border-l-4 border-l-rose-600 border-rose-300 bg-gradient-to-r from-rose-50/95 via-white to-amber-50/45 shadow-rose-900/10',
  },
};

export const STAFF_DUTY_STATUS = {
  on_duty: {
    id: 'on_duty',
    label: 'On Duty',
    attendanceLabel: 'Present',
    available: true,
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300',
  },
  on_site: {
    id: 'on_site',
    label: 'On Site',
    attendanceLabel: 'Present (Field)',
    available: true,
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-300',
  },
  break: {
    id: 'break',
    label: 'On Break',
    attendanceLabel: 'Away / Break',
    available: false,
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  off_duty: {
    id: 'off_duty',
    label: 'Off Duty',
    attendanceLabel: 'Absent / Leave',
    available: false,
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-300',
  },
};

export const ANNOUNCEMENT_PRIORITIES = {
  low: {
    id: 'low',
    label: 'Info',
    tone: 'blue',
    badgeClass: 'bg-sky-100 text-sky-950 border-sky-300',
  },
  medium: {
    id: 'medium',
    label: 'Normal',
    tone: 'teal',
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-300',
  },
  high: {
    id: 'high',
    label: 'Important',
    tone: 'amber',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-400',
  },
  emergency: {
    id: 'emergency',
    label: 'Urgent',
    tone: 'rose',
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-400',
  },
};

export function isStaffAvailable(dutyStatus) {
  return Boolean((STAFF_DUTY_STATUS[dutyStatus] || STAFF_DUTY_STATUS.on_duty).available);
}

export function doesAnnouncementTargetBlock(announcement, hostelBlock) {
  if (!announcement) return false;
  if (announcement.targetScope === 'all') return true;
  if (announcement.targetScope === 'boys') {
    return getGenderForHostel(hostelBlock) === 'boys';
  }
  if (announcement.targetScope === 'girls') {
    return getGenderForHostel(hostelBlock) === 'girls';
  }
  if (Array.isArray(announcement.targetBlocks)) {
    return announcement.targetBlocks.includes(hostelBlock);
  }
  return false;
}

export function getCategoryMeta(categoryId) {
  return MAINTENANCE_CATEGORIES.find((c) => c.id === categoryId) ?? MAINTENANCE_CATEGORIES[0];
}

export function getStatusMeta(statusId) {
  return COMPLAINT_STATUSES[statusId] ?? COMPLAINT_STATUSES.submitted;
}

export function getPriorityMeta(priorityId) {
  return PRIORITY_CONFIG[priorityId] ?? PRIORITY_CONFIG.medium;
}

export function getPrioritySurface(priorityId) {
  return (PRIORITY_CONFIG[priorityId] ?? PRIORITY_CONFIG.medium).cardSurface;
}
