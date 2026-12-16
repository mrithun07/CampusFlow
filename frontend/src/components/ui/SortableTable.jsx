import { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function SortableTable({
  caption,
  columns,
  rows,
  initialSortKey = null,
  initialDirection = 'descending',
  onRowClick,
  emptyState,
  getRowKey = (row) => row.id,
}) {
  const captionId = useId();
  const [sortState, setSortState] = useState({
    key: initialSortKey,
    direction: initialDirection,
  });
  const [announcement, setAnnouncement] = useState('');

  const sortedRows = useMemo(() => {
    if (!sortState.key) return rows;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col) return rows;

    const factor = sortState.direction === 'ascending' ? 1 : -1;
    const getValue = col.sortValue || ((row) => row[col.key]);

    return [...rows].sort((a, b) => {
      const valA = getValue(a);
      const valB = getValue(b);

      if (col.type === 'number' || col.type === 'date') {
        const numA = col.type === 'date' ? new Date(valA || 0).getTime() : Number(valA ?? 0);
        const numB = col.type === 'date' ? new Date(valB || 0).getTime() : Number(valB ?? 0);
        return factor * (numA - numB);
      }

      return factor * collator.compare(String(valA ?? ''), String(valB ?? ''));
    });
  }, [rows, columns, sortState]);

  const handleSort = (column) => {
    const nextDirection =
      sortState.key === column.key && sortState.direction === 'ascending'
        ? 'descending'
        : 'ascending';
    setSortState({ key: column.key, direction: nextDirection });
    setAnnouncement(
      `Sorted by ${column.label}, ${nextDirection}, ${sortedRows.length} rows`
    );
  };

  if (rows.length === 0 && emptyState) {
    return emptyState;
  }

  return (
    <div className="cf-card overflow-hidden rounded-2xl">
      <div role="status" aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="cf-table-region"
      >
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <caption id={captionId} className="visually-hidden">
            {caption}
          </caption>
          <thead>
            <tr className="border-b border-slate-200/80 bg-[#F8FBFF] text-xs font-bold tracking-wider text-slate-500 uppercase">
              {columns.map((col) => {
                const isSorted = sortState.key === col.key;
                const ariaSort = isSorted ? sortState.direction : undefined;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`${col.sortable ? 'p-0' : 'px-4 py-3.5'} ${col.headerClassName || ''}`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col)}
                        aria-description="Sortable"
                        className="flex min-h-[40px] w-full items-center gap-1.5 px-4 py-3 text-left text-xs font-bold tracking-wider uppercase transition hover:text-[#0F1E3D] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600"
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortState.direction === 'ascending' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            className="h-3.5 w-3.5 text-slate-400 opacity-80"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {sortedRows.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-blue-50/70'
                    : 'hover:bg-slate-50/70'
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 align-middle ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
