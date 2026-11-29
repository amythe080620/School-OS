import { cn } from "@/lib/utils";
import { BrandMark } from "./brand";

/**
 * Skeleton Loading (Task 1.10) — the canonical skeleton primitive every
 * screen uses for initial content load (shimmer on the theme's surface).
 */
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-md", className)} />;
}

/** A stack of skeleton lines - the common "loading a form/list" shape. */
export function SkeletonStack({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={i % 3 === 2 ? "h-4 w-2/3" : "h-4 w-full"} />
      ))}
    </div>
  );
}

/**
 * Loading spinner — for inline, in-progress states distinct from
 * skeleton placeholders (05_UI_UX_DESIGN_SYSTEM.md Section 27).
 */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="text-ink-2 flex items-center gap-2.5 text-sm">
      <span
        className="border-line-strong border-t-brand h-4 w-4 animate-spin rounded-full border-2"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}

/** Full-screen loading state - branded splash used while a session resolves. */
export function FullScreenLoading() {
  return (
    <div className="bg-canvas relative isolate flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-[#7c3aed] opacity-15 blur-[100px]"
      />
      <BrandMark size={56} className="animate-pulse rounded-2xl" />
      <Loading label="Securing your session…" />
    </div>
  );
}
