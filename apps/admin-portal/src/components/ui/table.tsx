import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Table (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 19). Semantic
 * <table> markup (not divs styled to look like a table) so screen readers
 * announce row/column relationships correctly - Section 34's Accessibility
 * Standards require correct assistive-technology semantics, and a real
 * <table> is the only way to get that for free.
 *
 * At Compact tier (05_UI_UX_DESIGN_SYSTEM.md Section 3), the wrapping div
 * scrolls horizontally rather than compressing columns unreadably, per
 * Section 19's explicit guidance - the pinned-identifying-column
 * refinement is a follow-up once a real, wide dataset (e.g., a Student
 * roster) exists to design against.
 */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-neutral-200">
      <table className="w-full min-w-max text-left text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-neutral-200 bg-neutral-50">{children}</thead>;
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-neutral-200">{children}</tbody>;
}

export function TableRow({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn("hover:bg-neutral-50", className)}>{children}</tr>;
}

export function TableHeaderCell({ children }: { children: ReactNode }) {
  return (
    <th scope="col" className="px-4 py-3 font-medium text-neutral-700">
      {children}
    </th>
  );
}

export function TableCell({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3 text-neutral-900">{children}</td>;
}
