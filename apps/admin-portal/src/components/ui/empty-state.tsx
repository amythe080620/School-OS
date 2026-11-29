"use client";

import type { ReactNode } from "react";
import { Button } from "./button";
import { IconInbox } from "./icons";
import { BrandMark } from "./brand";

/**
 * Empty State (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 29). One
 * canonical Empty State pattern, applied consistently everywhere -
 * "Empty Widget State" is this same component with widget copy.
 */
export function EmptyState({
  title,
  message,
  action,
  icon,
}: {
  title: string;
  message?: string | undefined;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="animate-fade-up border-line-strong bg-surface/60 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-12 text-center">
      <span className="bg-soft-gradient border-line text-brand-ink mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border">
        {icon ?? <IconInbox size={26} />}
      </span>
      <p className="text-ink text-base font-bold">{title}</p>
      {message && <p className="text-ink-2 max-w-sm text-sm">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/**
 * Error Page (Task 1.10 "Error Routes" - the generic error display, used
 * by app/error.tsx, app/not-found.tsx, and any screen's own load-failure
 * state).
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
    <div className="bg-canvas relative isolate flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden px-4 text-center">
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 -z-10 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-[#7c3aed] opacity-15 blur-[120px]"
      />
      <BrandMark size={48} className="rounded-2xl" />
      {code && (
        <p className="text-gradient tabular text-7xl font-extrabold tracking-tight">{code}</p>
      )}
      <h1 className="text-ink text-2xl font-extrabold tracking-tight">{title}</h1>
      {message && <p className="text-ink-2 max-w-sm text-sm">{message}</p>}
      <div className="mt-2 w-full max-w-xs">
        {action ?? (
          <Button type="button" variant="secondary" onClick={() => window.history.back()}>
            Go back
          </Button>
        )}
      </div>
    </div>
  );
}
