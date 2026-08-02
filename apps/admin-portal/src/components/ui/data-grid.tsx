import type { ReactNode } from "react";
import { Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell } from "./table";
import { Pagination } from "./pagination";
import { SkeletonStack } from "./skeleton";
import { EmptyState } from "./empty-state";

/**
 * DataGrid (Task 1.10) — the generic, reusable pattern every future
 * List screen (e.g., a future Student roster, per
 * 05_UI_UX_DESIGN_SYSTEM.md Section 19's Table/List guidance) plugs into,
 * combining Table + Pagination + the three required loading/empty/error
 * states (Task 1.10's "Skeleton Loading" / "Empty States" / "Error
 * States" requirements) into one component instead of every screen
 * reimplementing this composition.
 *
 * Generic over row type T - this file defines no business entity shape,
 * consistent with "Do NOT implement business widgets."
 */
export interface DataGridColumn<T> {
  header: string;
  render: (row: T) => ReactNode;
  key: string;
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
    return <SkeletonStack count={5} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHead>
          <TableRow>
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
