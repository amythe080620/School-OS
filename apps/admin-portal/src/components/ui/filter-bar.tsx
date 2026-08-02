/**
 * Filter Bar (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 25: "active
 * filters are always visibly indicated, with a clear, single-action way
 * to clear an individual filter or all filters at once"). Generic over
 * whatever filter shape a future screen defines - no business filter
 * fields are hardcoded here.
 */
export interface ActiveFilter {
  key: string;
  label: string;
}

export function FilterBar({
  filters,
  onRemove,
  onClearAll,
}: {
  filters: ActiveFilter[];
  onRemove: (key: string) => void;
  onClearAll: () => void;
}) {
  if (filters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <span
          key={filter.key}
          className="flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-700"
        >
          {filter.label}
          <button
            type="button"
            onClick={() => onRemove(filter.key)}
            aria-label={`Remove filter: ${filter.label}`}
            className="text-neutral-500 hover:text-neutral-900"
          >
            ✕
          </button>
        </span>
      ))}
      <button type="button" onClick={onClearAll} className="text-xs text-neutral-500 underline">
        Clear all
      </button>
    </div>
  );
}
