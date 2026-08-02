/**
 * Skeleton Loading (Task 1.10) — extracted, reusable version of the
 * inline skeleton pattern already used in Tasks 1.7-1.9's screens (e.g.
 * account/page.tsx's ProfileSkeleton). This is now the canonical version;
 * existing inline skeletons are not retroactively rewritten (per "never
 * rewrite completed work") but every NEW screen uses this component
 * instead of reinventing the pattern (06_DEVELOPMENT_RULES.md Section 18,
 * DRY).
 */
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-neutral-200 ${className}`} />;
}

/** A stack of skeleton lines - the common "loading a form/list" shape. */
export function SkeletonStack({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Loading spinner — for inline, in-progress states distinct from
 * skeleton placeholders (05_UI_UX_DESIGN_SYSTEM.md Section 27: skeletons
 * for initial content load, a lighter indicator for smaller updates).
 */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 text-sm text-neutral-600"
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}

/** Full-screen loading state - the same shape RequireAuth (Task 1.7) already uses inline, now reusable. */
export function FullScreenLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loading />
    </div>
  );
}
