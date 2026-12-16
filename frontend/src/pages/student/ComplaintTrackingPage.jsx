import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Filter, PlusCircle, Search, Wrench } from 'lucide-react';
import { SortableTable } from '../../components/ui/SortableTable';
import {
  CategoryBadge,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ComplaintDetailModal } from '../../components/complaints/ComplaintDetailModal';
import {
  COMPLAINT_STATUSES,
  MAINTENANCE_CATEGORIES,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useComplaints } from '../../hooks/useComplaints';
import { formatDateTime, getSlaStatus } from '../../utils/formatters';

export function ComplaintTrackingPage() {
  const { user } = useAuth();
  const { complaints, staff } = useComplaints();
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  const query = searchParams.get('q') || '';
  const activeSelectedId = routeId || selectedId || searchParams.get('highlight') || null;

  const setQuery = (nextVal) => {
    const next = new URLSearchParams(searchParams);
    if (nextVal) next.set('q', nextVal);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.studentId === user?.id),
    [complaints, user]
  );

  const pendingRatingCount = myComplaints.filter(
    (c) => c.status === 'verified' && !c.rating
  ).length;

  const filtered = useMemo(() => {
    const cleanQ = query.trim().toLowerCase();
    return myComplaints.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!cleanQ) return true;
      return (
        item.id.toLowerCase().includes(cleanQ) ||
        item.title.toLowerCase().includes(cleanQ) ||
        item.roomNumber.toLowerCase().includes(cleanQ)
      );
    });
  }, [myComplaints, query, statusFilter, categoryFilter]);

  const columns = useMemo(
    () => [
      {
        key: 'id',
        label: 'Ticket ID',
        sortable: true,
        render: (row) => (
          <span className="font-mono text-xs font-bold text-blue-700">{row.id}</span>
        ),
      },
      {
        key: 'title',
        label: 'Complaint & Location',
        sortable: true,
        render: (row) => (
          <div className="max-w-xs">
            <p className="truncate font-bold text-[#0F1E3D]">{row.title}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {row.hostelBlock} · Room {row.roomNumber}
            </p>
          </div>
        ),
      },
      {
        key: 'category',
        label: 'Category',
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
            <span className="text-xs font-semibold text-[#0F1E3D]">{tech.name}</span>
          ) : (
            <span className="text-xs text-slate-400">Unassigned</span>
          );
        },
      },
      {
        key: 'slaDueAt',
        label: 'SLA Window',
        sortable: true,
        type: 'date',
        render: (row) => {
          const sla = getSlaStatus(row.slaDueAt, row.status);
          return (
            <span
              className={`font-mono text-xs font-semibold ${
                sla.tone === 'red'
                  ? 'text-rose-600'
                  : sla.tone === 'amber'
                    ? 'text-amber-600'
                    : sla.tone === 'emerald'
                      ? 'text-emerald-600'
                      : 'text-slate-600'
              }`}
            >
              {sla.label}
            </span>
          );
        },
      },
      {
        key: 'updatedAt',
        label: 'Updated',
        sortable: true,
        type: 'date',
        render: (row) => (
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {formatDateTime(row.updatedAt)}
          </span>
        ),
      },
    ],
    [staff]
  );

  const closeModal = () => {
    setSelectedId(null);
    if (routeId) {
      navigate('/student/complaints', { replace: true });
      return;
    }
    if (searchParams.has('highlight')) {
      const next = new URLSearchParams(searchParams);
      next.delete('highlight');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <div className="space-y-5">
      {pendingRatingCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/85 px-5 py-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                {pendingRatingCount} Warden-approved repair{pendingRatingCount > 1 ? 's' : ''} ready for your rating
              </p>
              <p className="text-xs text-emerald-800">
                Click any &ldquo;Approved&rdquo; / &ldquo;Verified&rdquo; row below to submit your star rating.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('verified')}
            className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            Show Approved
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="cf-card flex flex-col gap-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search your complaints"
              placeholder="Search by Ticket ID, subject, or room..."
              className="cf-input w-full rounded-full py-2.5 pr-4 pl-10 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="cf-input rounded-full px-3.5 py-2 text-xs font-semibold"
              >
                <option value="all">All Categories</option>
                {MAINTENANCE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <Link
              to="/student/submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              New Complaint
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-blue-100 pt-3">
          {[
            { id: 'all', label: `All (${myComplaints.length})` },
            ...Object.values(COMPLAINT_STATUSES).map((st) => ({
              id: st.id,
              label: `${st.label} (${myComplaints.filter((c) => c.status === st.id).length})`,
            })),
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                statusFilter === pill.id
                  ? 'border-blue-500 bg-blue-600 text-white shadow-xs'
                  : 'border-blue-100 bg-[#F8FBFF] text-slate-600 hover:border-blue-300'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      <SortableTable
        caption="Student maintenance complaints tracking table"
        columns={columns}
        rows={filtered}
        initialSortKey="updatedAt"
        initialDirection="descending"
        onRowClick={(row) => setSelectedId(row.id)}
        emptyState={
          <EmptyState
            icon={Wrench}
            title="No matching complaints"
            description="Adjust your search or status filter, or raise a new hostel maintenance request."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                }}
                className="rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                Reset Filters
              </button>
            }
          />
        }
      />

      <ComplaintDetailModal
        complaintId={activeSelectedId}
        open={Boolean(activeSelectedId)}
        onClose={closeModal}
      />
    </div>
  );
}
