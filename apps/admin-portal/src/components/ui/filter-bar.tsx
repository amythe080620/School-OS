import { IconX } from "./icons";

/**
 * Filter Bar (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 25: "active
 * filters are always visibly indicated, with a clear, single-action way
 * to clear an individual filter or all filters at once").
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
          className="border-brand/25 bg-brand-soft text-brand-ink flex items-center gap-1.5 rounded-full border py-1 pr-1.5 pl-3 text-xs font-semibold"
        >
          {filter.label}
          <button
            type="button"
            onClick={() => onRemove(filter.key)}
            aria-label={`Remove filter: ${filter.label}`}
            className="hover:bg-brand/15 flex h-5 w-5 items-center justify-center rounded-full"
          >
            <IconX size={12} strokeWidth={2.5} />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-ink-3 hover:text-ink text-xs font-semibold"
      >
        Clear all
      </button>
    </div>
  );
}
