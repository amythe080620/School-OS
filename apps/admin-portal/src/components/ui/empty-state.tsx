import type { ReactNode } from "react";
import { Button } from "./button";

/**
 * Empty State (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 29).
 * "Empty Widget State" (Task 1.10's Dashboard Shell requirement) is this
 * same component used with widget-appropriate copy, not a separate one -
 * one canonical Empty State pattern, applied consistently everywhere,
 * per Section 29's own principle.
 */
export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 p-8 text-center">
      <p className="text-sm font-medium text-neutral-900">{title}</p>
      {message && <p className="text-sm text-neutral-600">{message}</p>}
      {action}
    </div>
  );
}

/**
 * Error Page (Task 1.10 "Error Routes" - the generic error display, used
 * by app/error.tsx, app/not-found.tsx, and any screen's own load-failure
 * state). Distinct from Task 1.7/1.8's Session Expired / Unauthorized /
 * Access Denied screens (auth-flow-specific, reused rather than
 * duplicated here) - this is the generic "something else went wrong"
 * display.
 */
export function ErrorPage({
  code,
  title,
  message,
  action,
}: {
  code?: string;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      {code && <p className="text-sm font-medium text-neutral-500">{code}</p>}
      <h1 className="text-xl font-semibold text-neutral-900">{title}</h1>
      {message && <p className="max-w-sm text-sm text-neutral-600">{message}</p>}
      {action ?? (
        <Button type="button" variant="secondary" onClick={() => window.history.back()}>
          Go back
        </Button>
      )}
    </div>
  );
}
