"use client";

import type { ReactNode } from "react";
import { RequireAuth } from "@school-os/api-client";
import { Sidebar } from "@/components/navigation/sidebar";
import { MobileHeader } from "@/components/navigation/mobile-header";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { GlobalHeader } from "@/components/header/global-header";

/**
 * Dashboard Layout (Task 1.10) — the authenticated application shell
 * every protected screen (starting with /dashboard, and every future
 * business-module screen) wraps itself in. Combines: Sidebar +
 * GlobalHeader (Expanded/Large tiers) OR MobileHeader + MobileBottomNav
 * (Compact tier), wrapped in RequireAuth (Task 1.7) so the entire shell
 * - not just its content - is protected consistently.
 *
 * "Every future page must plug into this layout without modification"
 * (Task 1.10's objective): a future screen imports DashboardLayout and
 * passes its content as children - no screen needs to know about
 * Sidebar/Header/BottomNav individually.
 */
export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar />
        <div className="flex flex-1 flex-col">
          <MobileHeader />
          <GlobalHeader />
          <main className="flex-1 pb-16 lg:pb-0">{children}</main>
        </div>
        <MobileBottomNav />
      </div>
    </RequireAuth>
  );
}
