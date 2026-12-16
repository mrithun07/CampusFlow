import {
  DEMO_USERS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_COMPLAINTS,
  INITIAL_STAFF,
} from '../data/seedData';
import {
  ANNOUNCEMENT_PRIORITIES,
  getGenderForHostel,
  HOSTEL_BLOCKS,
  PRIORITY_CONFIG,
  ROLES,
} from '../data/constants';
import { apiClient } from './apiClient';

const STORAGE_KEYS = {
  SESSION: 'campusflow_session_v3',
  COMPLAINTS: 'campusflow_complaints_v4',
  STAFF: 'campusflow_staff_v4',
  ANNOUNCEMENTS: 'campusflow_announcements_v4',
};

export const IS_API_ENABLED = import.meta.env.VITE_API_ENABLED === 'true';

export async function persistAction({ endpoint, method = 'post', body, onLocalCommit }) {
  if (IS_API_ENABLED) {
    const response = await apiClient({
      url: endpoint,
      method,
      data: body,
    });
    const localResult = onLocalCommit?.();
    return { source: 'laravel_api', data: response.data, localResult };
  }

  // Simulated async persistence delay when Laravel MySQL API is not enabled
  await new Promise((resolve) => setTimeout(resolve, 140));
  const localResult = onLocalCommit?.();
  return { source: 'local_simulation', data: localResult, localResult };
}

const VALID_HOSTEL_NAMES = new Set(HOSTEL_BLOCKS.map((b) => b.name));

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted browsing contexts
  }
}

export function loadInitialSession() {
  const session = readStorage(STORAGE_KEYS.SESSION, null);
  if (session) return session;

  // Migrate active role cleanly from v2/v1 without bringing along stale mock identities
  const prev =
    readStorage('campusflow_session_v2', null) ||
    readStorage('campusflow_session_v1', null);
  if (prev && DEMO_USERS[prev.role]) {
    const freshPreset = DEMO_USERS[prev.role];
    writeStorage(STORAGE_KEYS.SESSION, freshPreset);
    return freshPreset;
  }
  return null;
}

export function saveSession(user) {
  if (!user) {
    window.localStorage.removeItem(STORAGE_KEYS.SESSION);
    window.localStorage.removeItem('campusflow_session_v2');
    window.localStorage.removeItem('campusflow_session_v1');
    return;
  }
  writeStorage(STORAGE_KEYS.SESSION, user);
}

export function loadComplaints() {
  const saved = readStorage(STORAGE_KEYS.COMPLAINTS, null);
  if (
    Array.isArray(saved) &&
    saved.length > 0 &&
    saved.every((c) => VALID_HOSTEL_NAMES.has(c.hostelBlock))
  ) {
    return saved;
  }
  writeStorage(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS);
  return INITIAL_COMPLAINTS;
}

export function persistComplaints(complaints) {
  writeStorage(STORAGE_KEYS.COMPLAINTS, complaints);
}

export function loadStaff() {
  const saved = readStorage(STORAGE_KEYS.STAFF, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  writeStorage(STORAGE_KEYS.STAFF, INITIAL_STAFF);
  return INITIAL_STAFF;
}

export function persistStaff(staff) {
  writeStorage(STORAGE_KEYS.STAFF, staff);
}

export function loadAnnouncements() {
  const saved = readStorage(STORAGE_KEYS.ANNOUNCEMENTS, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  writeStorage(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
  return INITIAL_ANNOUNCEMENTS;
}

export function persistAnnouncements(announcements) {
  writeStorage(STORAGE_KEYS.ANNOUNCEMENTS, announcements);
}

function resizeImageToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl || !file.type.startsWith('image/')) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export async function preparePhotoAttachments(fileList, maxCount = 3) {
  const files = Array.from(fileList || []).slice(0, maxCount);
  return Promise.all(
    files.map(async (file) => {
      const dataUrl = file.type?.startsWith('image/')
        ? await resizeImageToDataUrl(file)
        : '';
      return {
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round((file.size || 1024) / 1024))} KB`,
        previewUrl: dataUrl || '',
        url: dataUrl || '',
      };
    })
  );
}

export function authenticateDemoUser({ identifier, password, role }) {
  const cleanIdentifier = (identifier || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();

  if (!cleanIdentifier || cleanPassword.length < 4) {
    throw new Error('Please enter your Woxsen ID/email and password (at least 4 characters).');
  }

  const preset = DEMO_USERS[role] || DEMO_USERS.student;
  const matchesPreset =
    cleanIdentifier === preset.email.toLowerCase() ||
    cleanIdentifier === preset.code.toLowerCase();

  if (matchesPreset) {
    return preset;
  }

  const derivedName = cleanIdentifier
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return {
    ...preset,
    name: derivedName || preset.name,
    email: cleanIdentifier.includes('@') ? cleanIdentifier : preset.email,
    initials: (derivedName || preset.name)
      .split(' ')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join(''),
  };
}

export function registerStudentUser({
  name,
  email,
  password,
  gender,
  hostelBlock,
  roomNumber,
  floor,
}) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanRoom = (roomNumber || '').trim();
  const cleanFloor = (floor || '').trim();

  if (cleanName.length < 2 || !cleanEmail.includes('@') || (password || '').length < 4) {
    throw new Error('Please fill your full name, valid Woxsen email, and password (4+ chars).');
  }

  if (!VALID_HOSTEL_NAMES.has(hostelBlock)) {
    throw new Error('Please select a valid Woxsen University hostel block.');
  }

  const validGender = gender === 'girls' ? 'girls' : 'boys';
  if (getGenderForHostel(hostelBlock) !== validGender) {
    throw new Error('Selected hostel block does not match selected gender.');
  }

  const initials = cleanName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return {
    id: `stu-${Date.now().toString().slice(-4)}`,
    code: `WU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    name: cleanName,
    email: cleanEmail,
    role: ROLES.STUDENT,
    gender: validGender,
    department: 'Woxsen University Resident',
    hostelBlock,
    blockCode: hostelBlock,
    roomNumber: cleanRoom || 'Configurable',
    floor: cleanFloor || 'Configurable',
    phone: 'On File',
    initials: initials || 'WU',
    isDemo: false,
  };
}

export function buildNewComplaint(payload, user, existingComplaints) {
  const now = new Date();
  const priorityMeta = PRIORITY_CONFIG[payload.priority] || PRIORITY_CONFIG.medium;
  const due = new Date(now.getTime() + priorityMeta.slaHours * 60 * 60 * 1000);

  const maxNumber = existingComplaints.reduce((max, item) => {
    const parts = String(item.id).split('-');
    const numeric = Number.parseInt(parts[2], 10);
    return Number.isFinite(numeric) && numeric > max ? numeric : max;
  }, 1048);

  const id = `CF-2026-${maxNumber + 1}`;
  const isoNow = now.toISOString();

  return {
    id,
    title: payload.title.trim(),
    description: payload.description.trim(),
    category: payload.category,
    priority: payload.priority,
    status: 'submitted',
    hostelBlock: payload.hostelBlock,
    roomNumber: payload.roomNumber.trim(),
    floor: (payload.floor || '').trim() || 'Configurable',
    studentId: user.id,
    studentName: user.name,
    studentCode: user.code,
    studentPhone: user.phone,
    preferredSlot: payload.preferredSlot || 'Anytime',
    assignedStaffId: null,
    isDemo: false,
    createdAt: isoNow,
    updatedAt: isoNow,
    slaDueAt: due.toISOString(),
    resolvedAt: null,
    wardenApproval: {
      status: 'none',
      reason: '',
      note: '',
      reviewedBy: '',
      reviewedAt: null,
    },
    rating: null,
    studentFeedback: '',
    partsUsed: [],
    attachments: (payload.attachments || []).map((item) =>
      typeof item === 'string'
        ? { name: item, url: '', sizeLabel: '' }
        : { name: item.name, url: item.url || item.previewUrl || '', sizeLabel: item.sizeLabel || '' }
    ),
    timeline: [
      {
        id: `tl-${Date.now()}`,
        status: 'submitted',
        label: 'Complaint Submitted',
        note: `Ticket raised by ${user.name} for ${payload.hostelBlock} (${payload.roomNumber.trim()}).`,
        actor: user.name,
        timestamp: isoNow,
      },
    ],
  };
}

export function buildAnnouncement(payload, user, existingId = null) {
  const title = (payload.title || '').trim();
  const description = (payload.description || '').trim();
  const date = (payload.date || '').trim() || new Date().toISOString().slice(0, 10);
  const priority = ANNOUNCEMENT_PRIORITIES[payload.priority] ? payload.priority : 'medium';
  const targetScope = ['all', 'boys', 'girls', 'specific'].includes(payload.targetScope)
    ? payload.targetScope
    : 'all';
  const targetBlocks =
    targetScope === 'specific'
      ? (payload.targetBlocks || []).filter((b) => VALID_HOSTEL_NAMES.has(b))
      : targetScope === 'boys'
        ? HOSTEL_BLOCKS.filter((b) => b.gender === 'boys').map((b) => b.name)
        : targetScope === 'girls'
          ? HOSTEL_BLOCKS.filter((b) => b.gender === 'girls').map((b) => b.name)
          : [];

  if (title.length < 4) {
    throw new Error('Announcement title must be at least 4 characters.');
  }
  if (description.length < 10) {
    throw new Error('Announcement description must be at least 10 characters.');
  }
  if (targetScope === 'specific' && targetBlocks.length === 0) {
    throw new Error('Please select at least one Woxsen hostel block for targeted announcements.');
  }

  const nowIso = new Date().toISOString();
  const tone = ANNOUNCEMENT_PRIORITIES[priority].tone;

  return {
    id: existingId || `ann-${Date.now()}`,
    title,
    description,
    detail: description,
    date,
    priority,
    targetScope,
    targetBlocks,
    tag: ANNOUNCEMENT_PRIORITIES[priority].label,
    tone,
    createdBy: user?.name || 'Hostel Warden (Demo)',
    createdAt: payload.createdAt || nowIso,
    updatedAt: nowIso,
    isDemo: false,
  };
}

export function resetAllDemoData() {
  writeStorage(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS);
  writeStorage(STORAGE_KEYS.STAFF, INITIAL_STAFF);
  writeStorage(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
  return {
    complaints: INITIAL_COMPLAINTS,
    staff: INITIAL_STAFF,
    announcements: INITIAL_ANNOUNCEMENTS,
  };
}
