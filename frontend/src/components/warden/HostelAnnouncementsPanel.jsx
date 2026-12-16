import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { AnnouncementPriorityBadge, DemoDataBadge } from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import { ModalDialog } from '../ui/ModalDialog';
import {
  ANNOUNCEMENT_PRIORITIES,
  BOYS_HOSTELS,
  GIRLS_HOSTELS,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';

const INITIAL_FORM = {
  title: '',
  description: '',
  date: '2026-12-16',
  priority: 'medium',
  targetScope: 'all',
  targetBlocks: [],
};

export function HostelAnnouncementsPanel() {
  const { user } = useAuth();
  const {
    announcements,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  } = useComplaints();
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [scopeFilter, setScopeFilter] = useState('all');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const visibleAnnouncements = useMemo(() => {
    const list = announcements || [];
    if (scopeFilter === 'all') return list;
    return list.filter((item) => item.targetScope === scopeFilter);
  }, [announcements, scopeFilter]);

  const toggleBlockSelection = (blockName) => {
    setForm((prev) => {
      const exists = prev.targetBlocks.includes(blockName);
      const nextBlocks = exists
        ? prev.targetBlocks.filter((b) => b !== blockName)
        : [...prev.targetBlocks, blockName];
      return { ...prev, targetBlocks: nextBlocks };
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormError('');
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      description: item.description || item.detail || '',
      date: item.date || '2026-12-16',
      priority: item.priority || 'medium',
      targetScope: item.targetScope || 'all',
      targetBlocks: item.targetBlocks || [],
    });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setFormError('');
    setSaving(true);
    try {
      if (editingId) {
        await updateAnnouncement(editingId, form, user);
        showToast({
          title: 'Announcement updated',
          description: `"${form.title.trim()}" synced to targeted student dashboards.`,
        });
      } else {
        await createAnnouncement(form, user);
        showToast({
          title: 'Announcement published',
          description: `"${form.title.trim()}" now visible on targeted student portals.`,
        });
      }
      resetForm();
    } catch (err) {
      setFormError(err?.message || 'Unable to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteAnnouncement(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      showToast({
        title: 'Announcement removed',
        description: `"${deleteTarget.title}" deleted.`,
        tone: 'info',
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Create / Edit Composer */}
      <section className="cf-surface-blue rounded-3xl p-5 xl:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-blue-200/80 pb-3.5">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4.5 w-4.5 text-blue-700" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#0A1633]">
              {editingId ? 'Edit Hostel Announcement' : 'Publish Hostel Announcement'}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-blue-800 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-900"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="ann-title"
              className="mb-1 block text-xs font-bold text-[#0A1633]"
            >
              Announcement Title *
            </label>
            <input
              id="ann-title"
              type="text"
              required
              minLength={4}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Tower 1 & Tower 2 · Electrical Feeder Check"
              className="cf-input w-full rounded-xl px-3.5 py-2.5 text-xs sm:text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ann-date"
                className="mb-1 block text-xs font-bold text-[#0A1633]"
              >
                Effective Date *
              </label>
              <input
                id="ann-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="cf-input w-full rounded-xl px-3 py-2 text-xs font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="ann-priority"
                className="mb-1 block text-xs font-bold text-[#0A1633]"
              >
                Priority *
              </label>
              <select
                id="ann-priority"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="cf-input w-full rounded-xl px-3 py-2 text-xs font-bold"
              >
                {Object.values(ANNOUNCEMENT_PRIORITIES).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#0A1633]">
              Target Woxsen Hostels *
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'all', label: 'All Hostels (12)' },
                { id: 'boys', label: 'Boys Hostels (5)' },
                { id: 'girls', label: 'Girls Hostels (7)' },
                { id: 'specific', label: 'Specific Blocks' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      targetScope: opt.id,
                      targetBlocks: opt.id === 'specific' ? p.targetBlocks : [],
                    }))
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    form.targetScope === opt.id
                      ? 'border-blue-600 bg-gradient-to-r from-blue-700 to-teal-600 text-white shadow-xs'
                      : 'border-blue-200 bg-white text-[#0A1633] hover:border-teal-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {form.targetScope === 'specific' && (
              <div className="mt-3 space-y-2.5 rounded-2xl border border-teal-200 bg-white/95 p-3">
                <div>
                  <p className="mb-1.5 text-[10px] font-extrabold tracking-wider text-blue-800 uppercase">
                    Boys Hostels (5)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {BOYS_HOSTELS.map((b) => {
                      const active = form.targetBlocks.includes(b.name);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => toggleBlockSelection(b.name)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-[#F8FBFF] text-slate-700 hover:border-blue-400'
                          }`}
                        >
                          {b.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-extrabold tracking-wider text-teal-800 uppercase">
                    Girls Hostels (7)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {GIRLS_HOSTELS.map((b) => {
                      const active = form.targetBlocks.includes(b.name);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => toggleBlockSelection(b.name)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-200 bg-[#F0FDFA] text-slate-700 hover:border-teal-400'
                          }`}
                        >
                          {b.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="ann-desc"
              className="mb-1 block text-xs font-bold text-[#0A1633]"
            >
              Description / Instructions *
            </label>
            <textarea
              id="ann-desc"
              rows={3}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Write schedule timings, safety precautions, or student guidance..."
              className="cf-input w-full rounded-xl px-3.5 py-2.5 text-xs sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="cf-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            {editingId ? 'Save Announcement Changes' : 'Publish to Hostel Dashboards'}
          </button>
        </form>
      </section>

      {/* Active Announcements List */}
      <section className="cf-card rounded-3xl p-5 xl:col-span-7">
        <div className="flex flex-col justify-between gap-3 border-b border-teal-200/70 pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-extrabold text-[#0A1633]">
              Active Woxsen Hostel Advisories ({visibleAnnouncements.length})
            </h3>
            <p className="text-xs text-slate-600">
              Automatically filtered on student dashboards by targeted hostel block.
            </p>
          </div>

          <select
            aria-label="Filter announcements by target audience"
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className="cf-input rounded-full px-3.5 py-1.5 text-xs font-bold"
          >
            <option value="all">All Audiences</option>
            <option value="boys">Boys Hostels Target</option>
            <option value="girls">Girls Hostels Target</option>
            <option value="specific">Block-Specific</option>
          </select>
        </div>

        {visibleAnnouncements.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={Megaphone}
              title="No announcements match this filter"
              description="Create a new Woxsen hostel announcement or switch audience filter."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {visibleAnnouncements.map((item) => {
              const targetSummary =
                item.targetScope === 'all'
                  ? 'All 12 Woxsen Hostels'
                  : item.targetScope === 'boys'
                    ? 'All 5 Boys Hostels'
                    : item.targetScope === 'girls'
                      ? 'All 7 Girls Hostels'
                      : (item.targetBlocks || []).join(', ');

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 transition ${
                    editingId === item.id
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                      : 'border-blue-200/80 bg-white/95'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <AnnouncementPriorityBadge priority={item.priority} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
                        {targetSummary}
                      </span>
                      {item.isDemo && <DemoDataBadge label="Demo" />}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-600">
                        <CalendarDays className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        {item.date}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="rounded-lg border border-blue-200 bg-white p-1.5 text-blue-800 transition hover:bg-blue-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.title}`}
                        className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-700 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <h4 className="mt-2 text-sm font-extrabold text-[#0A1633]">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#1E293B]">
                    {item.description || item.detail}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Hostel Announcement?"
        subtitle="This advisory will immediately disappear from targeted student dashboards."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-950">
            <p className="font-extrabold">{deleteTarget?.title}</p>
            <p className="mt-1 text-rose-900">{deleteTarget?.description}</p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800 disabled:opacity-60"
            >
              {deleting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Delete Announcement
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
