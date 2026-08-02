import { Button } from "./button";

/**
 * Pagination (Task 1.10) — the UI counterpart to the pagination contract
 * already fixed server-side in 04_API_STANDARDS.md Section 10. Purely
 * presentational/controlled: the parent screen owns the current page
 * state and API call, this component only renders controls and reports
 * intent via onPageChange - consistent with every other component in
 * this file being a stateless UI primitive.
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
        className="w-auto"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-neutral-600" aria-live="polite">
        Page {page} of {totalPages}
      </span>
      <Button
        type="button"
        variant="secondary"
        className="w-auto"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
