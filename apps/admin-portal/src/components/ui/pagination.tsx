import { Button } from "./button";
import { IconChevronLeft, IconChevronRight } from "./icons";

/**
 * Pagination (Task 1.10) — the UI counterpart to the server-side
 * pagination contract (04_API_STANDARDS.md Section 10). Purely
 * presentational/controlled: the parent owns page state and the API call.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      <Button
        type="button"
        variant="secondary"
        className="w-auto px-3.5"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <IconChevronLeft size={16} />
        Previous
      </Button>
      <span className="tabular text-ink-2 text-sm" aria-live="polite">
        Page <span className="text-ink font-bold">{page}</span> of{" "}
        <span className="text-ink font-bold">{totalPages}</span>
      </span>
      <Button
        type="button"
        variant="secondary"
        className="w-auto px-3.5"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <IconChevronRight size={16} />
      </Button>
    </nav>
  );
}
