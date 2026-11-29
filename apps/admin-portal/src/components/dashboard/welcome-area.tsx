"use client";

import type { ReactNode } from "react";
import { useAuth } from "@school-os/api-client";
import { displayName, roleLabel } from "@/lib/identity";

/**
 * Welcome Area (Task 1.10's Dashboard Shell) - THERAY hero: live status
 * chip, greeting from the caller's real identity, today's date, and an
 * optional actions slot for the page's primary calls to action.
 */
export function WelcomeArea({ actions }: { actions?: ReactNode }) {
  const { state } = useAuth();

  if (state.status !== "authenticated") return null;

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const role = roleLabel(state.session.isSuperAdmin, state.roles);
  const today = now.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="accent-top border-line bg-surface shadow-card relative isolate overflow-hidden rounded-3xl border p-6 sm:p-8">
      <div aria-hidden="true" className="bg-soft-gradient absolute inset-0 -z-10 opacity-80" />
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-16 -z-10 h-64 w-64 rounded-full bg-[#7c3aed] opacity-[0.14] blur-3xl dark:opacity-25"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-28 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#2563eb] opacity-[0.10] blur-3xl dark:opacity-20"
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="border-success/30 bg-success-soft text-success inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-bold tracking-wide uppercase">
              <span className="bg-success h-1.5 w-1.5 rounded-full" />
              Live
            </span>
            <span className="border-brand/25 bg-brand-soft text-brand-ink inline-flex items-center rounded-full border px-2.5 py-1 font-bold tracking-wide uppercase">
              {role}
            </span>
            <span className="text-ink-3 font-medium">{today}</span>
          </div>
          <h1 className="text-ink mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            {greeting},{" "}
            <span className="text-gradient">{displayName(state.session.userEmail)}</span>
          </h1>
          <p className="text-ink-2 mt-2 max-w-xl text-sm sm:text-base">
            {state.session.isSuperAdmin
              ? "Here's the pulse of every school on the platform."
              : "Here's what's happening across your school today."}
          </p>
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
    </section>
  );
}
