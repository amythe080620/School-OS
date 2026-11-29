import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Table (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 19). Semantic
 * <table> markup so screen readers announce row/column relationships
 * correctly (Section 34). At Compact tier the wrapper scrolls
 * horizontally rather than compressing columns unreadably.
 *
 * THERAY ledger styling: bordered card container, uppercase tracked
 * header labels on a subtle surface, hairline row dividers and a soft
 * hover state.
 */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="border-line bg-surface shadow-card w-full overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-max text-left text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead className="border-line bg-surface-2 border-b">{children}</thead>;
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-line divide-y">{children}</tbody>;
}

export function TableRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <tr className={cn("hover:bg-surface-2/80 transition-colors duration-150", className)}>
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children }: { children: ReactNode }) {
  return (
    <th
      scope="col"
      className="text-ink-3 px-5 py-3 text-[11px] font-bold tracking-[0.08em] whitespace-nowrap uppercase"
    >
      {children}
    </th>
  );
}

export function TableCell({ children }: { children: ReactNode }) {
  return <td className="tabular text-ink px-5 py-3.5">{children}</td>;
}
