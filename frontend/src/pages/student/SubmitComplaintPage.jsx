import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Paperclip,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { CategoryIconTile } from '../../components/ui/StatusBadge';
import {
  getGenderForHostel,
  getHostelsByGender,
  HOSTEL_GENDERS,
  MAINTENANCE_CATEGORIES,
  PRIORITY_CONFIG,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { preparePhotoAttachments } from '../../services/campusFlowService';

const VISIT_SLOTS = [
  'Immediate Access (Urgent)',
  '10:00 AM – 01:00 PM',
  '02:00 PM – 05:00 PM',
  '05:00 PM – 07:00 PM',
  'Anytime (Roommate Available)',
];

export function SubmitComplaintPage() {
  const { user } = useAuth();
  const { createComplaint } = useComplaints();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialCat = searchParams.get('category');
  const initialPriority = searchParams.get('priority');
  const initialGender =
    user?.gender || getGenderForHostel(user?.hostelBlock) || 'boys';

  const [category, setCategory] = useState(
    MAINTENANCE_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : 'electrical'
  );
  const [priority, setPriority] = useState(
    PRIORITY_CONFIG[initialPriority] ? initialPriority : 'medium'
  );
  const [gender, setGender] = useState(initialGender);
  const [hostelBlock, setHostelBlock] = useState(() => {
    const list = getHostelsByGender(initialGender);
    return list.some((b) => b.name === user?.hostelBlock)
      ? user.hostelBlock
      : list[0].name;
  });
  const [floor, setFloor] = useState(user?.floor || '');
  const [roomNumber, setRoomNumber] = useState(user?.roomNumber || '');
  const [preferredSlot, setPreferredSlot] = useState(VISIT_SLOTS[2]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState([]);

  const filteredHostels = getHostelsByGender(gender);

  const selectedCategoryMeta =
    MAINTENANCE_CATEGORIES.find((c) => c.id === category) || MAINTENANCE_CATEGORIES[0];
  const selectedPriorityMeta =
    PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;

  const handleGenderSwitch = (nextGender) => {
    setGender(nextGender);
    const validHostels = getHostelsByGender(nextGender);
    if (!validHostels.some((b) => b.name === hostelBlock)) {
      setHostelBlock(validHostels[0]?.name || '');
    }
  };

  const handleFilePick = async (event) => {
    const prepared = await preparePhotoAttachments(event.target.files, 3);
    setAttachments((prev) => [...prev, ...prepared].slice(0, 3));
    event.target.value = '';
  };

  const removeAttachment = (name) => {
    setAttachments((prev) => prev.filter((item) => item.name !== name));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const created = createComplaint(
      {
        title,
        description,
        category,
        priority,
        hostelBlock,
        floor,
        roomNumber,
        preferredSlot,
        attachments: attachments.map((a) => ({
          name: a.name,
          url: a.url || a.previewUrl || '',
          sizeLabel: a.sizeLabel,
        })),
      },
      user
    );

    showToast({
      title: `Ticket ${created.id} submitted`,
      description: `Routed to ${hostelBlock} Warden triage (${selectedPriorityMeta.label} priority).`,
    });

    navigate(`/student/complaints?highlight=${encodeURIComponent(created.id)}`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-8">
        <section className="cf-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4">
            <span className="font-mono text-xs font-bold text-blue-700">01</span>
            <h2 className="mt-1 text-lg font-extrabold text-[#0B1530]">
              Select Maintenance Category
            </h2>
            <p className="text-xs text-slate-600">
              Each trade category routes directly to Woxsen engineering specialists.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MAINTENANCE_CATEGORIES.map((cat) => {
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex flex-col rounded-2xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-blue-600 bg-blue-50/90 ring-2 ring-blue-500/25'
                      : 'border-blue-200/70 bg-white/85 hover:border-blue-400'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <CategoryIconTile category={cat.id} size="sm" />
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {cat.slaHours}h SLA
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#0B1530]">{cat.label}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                    {cat.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="cf-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4">
            <span className="font-mono text-xs font-bold text-blue-700">02</span>
            <h2 className="mt-1 text-lg font-extrabold text-[#0B1530]">
              Hostel Block, Room & Visit Slot
            </h2>
            <p className="text-xs text-slate-600">
              Select Boys or Girls hostel to filter valid Woxsen hostel blocks. Floor and
              room are freely configurable.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-[#0B1530]">
                Gender / Hostel Category
              </span>
              <div className="grid grid-cols-2 gap-2">
                {HOSTEL_GENDERS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGenderSwitch(g.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      gender === g.id
                        ? 'border-blue-600 bg-blue-100 text-blue-900 ring-2 ring-blue-500/20'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-blue-400'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="cf-block"
                className="mb-1.5 block text-xs font-bold text-[#0B1530]"
              >
                Hostel Block ({gender === 'boys' ? '5 Boys' : '7 Girls'})
              </label>
              <select
                id="cf-block"
                value={hostelBlock}
                onChange={(e) => setHostelBlock(e.target.value)}
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                {filteredHostels.map((block) => (
                  <option key={block.id} value={block.name}>
                    {block.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cf-floor" className="block text-xs font-bold text-[#0B1530]">
                Floor (Configurable)
              </label>
              <span id="floor-hint" className="mt-0.5 mb-1.5 block text-[11px] text-slate-500">
                Example: Ground Floor, 2nd Floor, 5th Floor
              </span>
              <input
                id="cf-floor"
                type="text"
                required
                minLength={1}
                aria-describedby="floor-hint"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder="Enter floor"
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Enter the floor for this complaint.
              </div>
            </div>

            <div>
              <label htmlFor="cf-room" className="block text-xs font-bold text-[#0B1530]">
                Room / Specific Area (Configurable)
              </label>
              <span id="room-hint" className="mt-0.5 mb-1.5 block text-[11px] text-slate-500">
                Example: 314, Corridor, or Common Washroom
              </span>
              <input
                id="cf-room"
                type="text"
                required
                minLength={1}
                aria-describedby="room-hint"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="Enter room or area"
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Enter your room number or area name.
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="cf-slot" className="block text-xs font-bold text-[#0B1530]">
                Preferred Technician Visit Slot
              </label>
              <span className="mt-0.5 mb-1.5 block text-[11px] text-slate-500">
                When you or a roommate can grant room access
              </span>
              <select
                id="cf-slot"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
              >
                {VISIT_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="cf-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4">
            <span className="font-mono text-xs font-bold text-blue-700">03</span>
            <h2 className="mt-1 text-lg font-extrabold text-[#0B1530]">
              Issue Details & Urgency
            </h2>
          </div>

          <div className="space-y-5">
            <div>
              <span className="mb-2 block text-xs font-bold text-[#0B1530]">
                Urgency Level
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {Object.values(PRIORITY_CONFIG).map((item) => {
                  const active = priority === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPriority(item.id)}
                      className={`rounded-2xl border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-blue-600 bg-blue-100/80 ring-2 ring-blue-500/20'
                          : 'border-blue-200/70 bg-white hover:border-blue-400'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#0B1530]">{item.label}</p>
                      <p className="mt-0.5 font-mono text-[11px] font-semibold text-slate-600">
                        {item.slaHours}h SLA
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="cf-title" className="block text-xs font-bold text-[#0B1530]">
                Complaint Subject
              </label>
              <span id="title-hint" className="mt-0.5 mb-1.5 block text-[11px] text-slate-500">
                Minimum 8 characters · Summarize the issue concisely
              </span>
              <input
                id="cf-title"
                type="text"
                required
                minLength={8}
                maxLength={120}
                aria-describedby="title-hint"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Study desk power socket sparks when plugging adapter"
                className="cf-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
              <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Please enter a clear subject (at least 8 characters).
              </div>
            </div>

            <div>
              <label htmlFor="cf-desc" className="block text-xs font-bold text-[#0B1530]">
                Detailed Description
              </label>
              <span id="desc-hint" className="mt-0.5 mb-1.5 block text-[11px] text-slate-500">
                Minimum 15 characters · Mention symptoms, exact fixture, or safety risk
              </span>
              <textarea
                id="cf-desc"
                rows={4}
                required
                minLength={15}
                aria-describedby="desc-hint"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe when the issue started and any specific observations..."
                className="cf-input w-full rounded-xl px-4 py-3 text-sm"
              />
              <div className="cf-field-error mt-1.5 items-center gap-1.5 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Please provide at least 15 characters so technicians come prepared.
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#0B1530]">
                Photo Evidence (Optional · max 3 files)
              </span>
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-blue-400 bg-[#EFF6FF]/65 px-4 py-5 text-center transition hover:border-blue-600 hover:bg-blue-50">
                <Upload className="h-5 w-5 text-blue-700" aria-hidden="true" />
                <span className="mt-2 text-xs font-bold text-[#0B1530]">
                  Click to attach photo or fixture snapshot
                </span>
                <span className="mt-0.5 text-[11px] text-slate-600">
                  PNG, JPG up to 5MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilePick}
                  className="visually-hidden"
                />
              </label>

              {attachments.length > 0 && (
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {attachments.map((file) => (
                    <div
                      key={file.name}
                      className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {file.previewUrl ? (
                          <img
                            src={file.previewUrl}
                            alt={file.name}
                            className="h-9 w-9 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <Paperclip className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#0B1530]">
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-500">{file.sizeLabel}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAttachment(file.name)}
                        aria-label={`Remove ${file.name}`}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/student')}
            className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="cf-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Submit Maintenance Complaint
          </button>
        </div>
      </form>

      <aside className="space-y-4 lg:col-span-4">
        <div className="cf-card sticky top-6 rounded-3xl border-blue-300 p-5">
          <div className="flex items-center gap-3">
            <CategoryIconTile category={selectedCategoryMeta.id} />
            <div>
              <p className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
                Routing Preview
              </p>
              <h3 className="text-base font-extrabold text-[#0B1530]">
                {selectedCategoryMeta.label}
              </h3>
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-600">
            {selectedCategoryMeta.description}
          </p>

          <dl className="mt-5 space-y-3 border-t border-blue-200/70 pt-4 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Hostel Category</dt>
              <dd className="font-bold text-[#0B1530]">
                {gender === 'boys' ? 'Boys Hostel' : 'Girls Hostel'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Hostel Block</dt>
              <dd className="font-bold text-blue-700">{hostelBlock}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Room & Floor</dt>
              <dd className="font-mono font-bold text-[#0B1530]">
                {roomNumber || '—'} · {floor || '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Urgency SLA</dt>
              <dd className="inline-flex items-center gap-1 font-mono font-bold text-amber-700">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedPriorityMeta.label} ({selectedPriorityMeta.slaHours}h)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500">Visit Window</dt>
              <dd className="text-right font-semibold text-slate-700">{preferredSlot}</dd>
            </div>
          </dl>

          <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
            <p className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Closed-Loop Tracking Enabled
            </p>
            <p className="mt-1 leading-relaxed text-emerald-800">
              You receive an instant <span className="font-mono font-bold">CF-2026</span>{' '}
              ticket ID and retain final sign-off control before closure.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
