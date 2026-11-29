"use client";

import type { ReactNode } from "react";
import { useAuth } from "@school-os/api-client";
import { useIdentity } from "@/components/use-identity";

/**
 * Welcome Area (Task 1.10's Dashboard Shell) - a slim greeting strip:
 * live status + role + date, greeting from the caller's real identity,
 * and an optional actions slot for the page's primary calls to action.
 * Kept low and quiet so the metrics below stay above the fold.
 */
export function WelcomeArea({ actions }: { actions?: ReactNode }) {
  const { state } = useAuth();
  const me = useIdentity();

  if (state.status !== "authenticated") return null;

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <section className="border-line bg-surface shadow-card relative isolate overflow-hidden rounded-2xl border px-5 py-4 sm:px-6">
      <div
        aria-hidden="true"
        className="bg-soft-gradient absolute inset-0 -z-10 opacity-60 dark:opacity-35"
      />
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-ink-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="text-success inline-flex items-center gap-1.5 font-semibold">
              <span className="bg-success h-1.5 w-1.5 rounded-full" />
              Live
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-brand-ink font-semibold">{me.role}</span>
            <span aria-hidden="true">·</span>
            <span>{today}</span>
          </p>
          <h1 className="text-ink mt-1 text-xl font-bold tracking-tight sm:text-[22px]">
            {greeting}, <span className="text-brand-ink">{me.firstName}</span>
          </h1>
          <p className="text-ink-2 mt-0.5 text-[13px]">
            {state.session.isSuperAdmin
              ? "Here's the pulse of every school on the platform."
              : "Here's what's happening across your school today."}
          </p>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}
