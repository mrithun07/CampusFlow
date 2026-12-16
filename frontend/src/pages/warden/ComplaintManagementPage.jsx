import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckSquare,
  ClipboardList,
  Loader2,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { SortableTable } from '../../components/ui/SortableTable';
import {
  CategoryBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';
import { AssignStaffModal } from '../../components/complaints/AssignStaffModal';
import {
  BOYS_HOSTELS,
  COMPLAINT_STATUSES,
  getGenderForHostel,
  getHostelsByGender,
  GIRLS_HOSTELS,
  isStaffAvailable,
  MAINTENANCE_CATEGORIES,
  PRIORITY_CONFIG,
  STAFF_DUTY_STATUS,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../hooks/useToast';
import { formatDateTime, getSlaStatus } from '../../utils/formatters';

export function ComplaintManagementPage() {
  const { user } = useAuth();
  const { complaints, staff, assignComplaint } = useComplaints();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const blockFilter = searchParams.get('block') || 'all';
  const [genderFilter, setGenderFilter] = useState(() =>
    blockFilter !== 'all' ? getGenderForHostel(blockFilter) : 'all'
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStaffId, setBulkStaffId] = useState(staff[0]?.id || '');
  const [confirmBulkUnavailable, setConfirmBulkUnavailable] = useState(false);
  const [bulkAssigning, setBulkAssigning] = useState(false);

  const [inspectId, setInspectId] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  const setQuery = (nextVal) => {
    const next = new URLSearchParams(searchParams);
    if (nextVal) next.set('q', nextVal);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const setBlockFilter = (nextBlock) => {
    const next = new URLSearchParams(searchParams);
    if (nextBlock && nextBlock !== 'all') next.set('block', nextBlock);
    else next.delete('block');
    setSearchParams(next, { replace: true });
  };

  const handleGenderChange = (nextGender) => {
    setGenderFilter(nextGender);
    if (nextGender !== 'all' && blockFilter !== 'all') {
      const valid = getHostelsByGender(nextGender);
      if (!valid.some((b) => b.name === blockFilter)) {
        setBlockFilter('all');
      }
    }
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('q');
    next.delete('block');
    setSearchParams(next, { replace: true });
    setGenderFilter('all');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setStatusFilter('all');
    setOnlyUnassigned(false);
  };

  const filtered = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    return complaints.filter((item) => {
      if (genderFilter !== 'all' && getGenderForHostel(item.hostelBlock) !== genderFilter) {
        return false;
      }
      if (blockFilter !== 'all' && item.hostelBlock !== blockFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
      if (onlyUnassigned && item.assignedStaffId) return false;
      if (!cleanQ) return true;
      return (
        item.id.toLowerCase().includes(cleanQ) ||
        item.title.toLowerCase().includes(cleanQ) ||
        item.roomNumber.toLowerCase().includes(cleanQ) ||
        item.hostelBlock.toLowerCase().includes(cleanQ) ||
        item.studentName.toLowerCase().includes(cleanQ)
      );
    });
  }, [
    complaints,
    query,
    genderFilter,
    blockFilter,
    statusFilter,
    categoryFilter,
    priorityFilter,
    onlyUnassigned,
  ]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const executeBulkAssign = async (confirmUnavailable = false) => {
    if (!bulkStaffId || selectedIds.length === 0 || bulkAssigning) return;
    const chosen = staff.find((s) => s.id === bulkStaffId);
    if (chosen && !isStaffAvailable(chosen.dutyStatus) && !confirmUnavailable) {
      setConfirmBulkUnavailable(true);
      return;
    }

    setBulkAssigning(true);
    try {
      await Promise.all(
        selectedIds.map((complaintId) =>
          assignComplaint({
            complaintId,
            staffId: bulkStaffId,
            wardenNote: `Batch assigned by ${user?.name || 'Warden Desk'}.`,
            actorName: user?.name,
            confirmUnavailable,
          })
        )
      );
      showToast({
        title: `Assigned ${selectedIds.length} ticket${selectedIds.length > 1 ? 's' : ''}`,
        description: `Dispatched to ${chosen?.name}.`,
      });
      setSelectedIds([]);
      setConfirmBulkUnavailable(false);
    } finally {
      setBulkAssigning(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: 'select',
        label: 'Pick',
        sortable: false,
        render: (row) => (
          <input
            type="checkbox"
            checked={selectedIds.includes(row.id)}
            onChange={(e) => {
              e.stopPropagation();
              toggleSelect(row.id);
            }}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Select ${row.id}`}
            className="h-4 w-4 rounded border-slate-300"
          />
        ),
      },
      {
        key: 'id',
        label: 'Ticket',
        sortable: true,
        render: (row) => (
          <div>
            <span className="font-mono text-xs font-bold text-blue-700">{row.id}</span>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              {formatDateTime(row.createdAt)}
            </p>
          </div>
        ),
      },
      {
        key: 'title',
        label: 'Issue & Hostel Location',
        sortable: true,
        render: (row) => (
          <div className="max-w-xs">
            <p className="truncate font-bold text-[#0B1530]">{row.title}</p>
            <p className="mt-0.5 text-xs font-semibold text-blue-800">
              {row.hostelBlock} · Room {row.roomNumber} ·{' '}
              <span className="font-normal text-slate-600">{row.studentName}</span>
            </p>
          </div>
        ),
      },
      {
        key: 'category',
        label: 'Trade',
        sortable: true,
        render: (row) => <CategoryBadge category={row.category} compact />,
      },
      {
        key: 'priority',
        label: 'Priority',
        sortable: true,
        render: (row) => <PriorityBadge priority={row.priority} />,
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: 'assignedStaffId',
        label: 'Technician',
        sortable: false,
        render: (row) => {
          const tech = staff.find((s) => s.id === row.assignedStaffId);
          return tech ? (
            <div>
              <p className="text-xs font-bold text-[#0B1530]">{tech.name}</p>
              <p className="text-[11px] text-slate-500">{tech.roleTitle}</p>
            </div>
          ) : (
            <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
              Unassigned
            </span>
          );
        },
      },
      {
        key: 'slaDueAt',
        label: 'SLA',
        sortable: true,
        type: 'date',
        render: (row) => {
          const sla = getSlaStatus(row.slaDueAt, row.status);
          return (
            <span
              className={`font-mono text-xs font-bold ${
                sla.tone === 'red'
                  ? 'text-rose-700'
                  : sla.tone === 'amber'
                    ? 'text-amber-700'
                    : sla.tone === 'emerald'
                      ? 'text-emerald-700'
                      : 'text-slate-600'
              }`}
            >
              {sla.label}
            </span>
          );
        },
      },
      {
        key: 'actions',
        label: 'Actions',
        sortable: false,
        render: (row) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAssignTarget(row);
            }}
            className="cf-btn-primary rounded-full px-3 py-1.5 text-xs font-bold"
          >
            {row.assignedStaffId ? 'Reassign' : 'Assign'}
          </button>
        ),
      },
    ],
    [selectedIds, staff]
  );

  const visibleHostelOptions = getHostelsByGender(genderFilter);

  return (
    <div className="space-y-5">
      <section className="cf-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search complaints"
              placeholder="Search ticket ID, hostel, room, or student..."
              className="cf-input w-full rounded-full py-2.5 pr-4 pl-10 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by gender category"
              value={genderFilter}
              onChange={(e) => handleGenderChange(e.target.value)}
              className="cf-input w-full rounded-full px-3.5 py-2.5 text-xs font-bold"
            >
              <option value="all">All Hostels (12)</option>
              <option value="boys">Boys Hostels (5)</option>
              <option value="girls">Girls Hostels (7)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by hostel block"
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              className="cf-input w-full rounded-full px-3.5 py-2.5 text-xs font-bold"
            >
              <option value="all">All Selected Blocks</option>
              {genderFilter === 'all' ? (
                <>
                  <optgroup label="Boys Hostels">
                    {BOYS_HOSTELS.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Girls Hostels">
                    {GIRLS_HOSTELS.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                </>
              ) : (
                visibleHostelOptions.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by trade category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="cf-input w-full rounded-full px-3.5 py-2.5 text-xs font-bold"
            >
              <option value="all">All Categories</option>
              {MAINTENANCE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cf-input w-full rounded-full px-3.5 py-2.5 text-xs font-bold"
            >
              <option value="all">All Statuses</option>
              {Object.values(COMPLAINT_STATUSES).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-200/70 pt-3">
          <div className="flex flex-wrap items-center gap-4">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="cf-input rounded-full px-3 py-1.5 text-xs font-bold"
            >
              <option value="all">All Priorities</option>
              {Object.values(PRIORITY_CONFIG).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={onlyUnassigned}
                onChange={(e) => setOnlyUnassigned(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Unassigned only
            </label>

            <span className="font-mono text-xs font-semibold text-slate-600">
              Showing {filtered.length} of {complaints.length} tickets
            </span>
          </div>

          {(query ||
            genderFilter !== 'all' ||
            blockFilter !== 'all' ||
            categoryFilter !== 'all' ||
            priorityFilter !== 'all' ||
            statusFilter !== 'all' ||
            onlyUnassigned) && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {selectedIds.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-blue-300 bg-blue-100/80 px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#0B1530]">
              <CheckSquare className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>{selectedIds.length} complaint(s) selected</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Users className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <select
                aria-label="Select technician for bulk assignment"
                value={bulkStaffId}
                onChange={(e) => {
                  setBulkStaffId(e.target.value);
                  setConfirmBulkUnavailable(false);
                }}
                className="cf-input rounded-full px-3.5 py-2 text-xs font-bold"
              >
                {staff.map((m) => {
                  const st = STAFF_DUTY_STATUS[m.dutyStatus] || STAFF_DUTY_STATUS.on_duty;
                  return (
                    <option key={m.id} value={m.id}>
                      {m.name} ({st.label})
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                disabled={bulkAssigning}
                onClick={() => executeBulkAssign(false)}
                className="cf-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-60"
              >
                {bulkAssigning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Dispatch Selected
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setConfirmBulkUnavailable(false);
                }}
                className="rounded-full border border-blue-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>

          {confirmBulkUnavailable && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <span className="inline-flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Selected technician is unavailable. Confirm bulk override dispatch?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmBulkUnavailable(false)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1 font-bold text-slate-800 hover:bg-amber-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={bulkAssigning}
                  onClick={() => executeBulkAssign(true)}
                  className="rounded-lg bg-amber-700 px-3 py-1 font-bold text-white hover:bg-amber-800"
                >
                  Confirm Override
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <SortableTable
        caption="Warden complaint management and technician assignment table"
        columns={columns}
        rows={filtered}
        initialSortKey="createdAt"
        initialDirection="descending"
        onRowClick={(row) => setInspectId(row.id)}
        emptyState={
          <EmptyState
            icon={ClipboardList}
            title="No complaints match current filters"
            description="Try clearing the gender, block, status, or category filter to inspect all hostel tickets."
          />
        }
      />

      <ComplaintDetailModal
        complaintId={inspectId}
        open={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
        onRequestAssign={(c) => setAssignTarget(c)}
      />

      <AssignStaffModal
        key={assignTarget?.id || 'assign-modal'}
        complaint={assignTarget}
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
      />
    </div>
  );
}
