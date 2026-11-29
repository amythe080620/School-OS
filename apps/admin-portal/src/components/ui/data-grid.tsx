import type { ReactNode } from "react";
import { Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell } from "./table";
import { Pagination } from "./pagination";
import { Skeleton } from "./skeleton";
import { EmptyState } from "./empty-state";

/**
 * DataGrid (Task 1.10) — the generic, reusable pattern every List screen
 * plugs into, combining Table + Pagination + the loading/empty states
 * into one component instead of every screen reimplementing this
 * composition. Generic over row type T - defines no business entity.
 */
export interface DataGridColumn<T> {
  header: string;
  render: (row: T) => ReactNode;
  key: string;
}

function DataGridSkeleton({ columns }: { columns: number }) {
  const cols = Math.max(2, Math.min(columns, 6));
  return (
    <div
      className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="border-line bg-surface-2 flex gap-6 border-b px-5 py-3.5">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1 opacity-70" />
        ))}
      </div>
      {Array.from({ length: 6 }).map((_, row) => (
        <div
          key={row}
          className="border-line flex items-center gap-6 border-b px-5 py-4 last:border-0"
        >
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className={`h-3.5 flex-1 ${i === 0 ? "max-w-[220px]" : ""}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DataGrid<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  emptyTitle = "No data",
  emptyMessage,
  page,
  totalPages,
  onPageChange,
}: {
  columns: Array<DataGridColumn<T>>;
  rows: T[];
  rowKey: (row: T) => string;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}) {
  if (isLoading) {
    return <DataGridSkeleton columns={columns.length} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }

  return (
    <div className="animate-fade-up space-y-4">
      <Table>
        <TableHead>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHeaderCell key={col.key}>{col.header}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)}>
              {columns.map((col) => (
                <TableCell key={col.key}>{col.render(row)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {page !== undefined && totalPages !== undefined && onPageChange && (
        <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
      )}
    </div>
  );
}
