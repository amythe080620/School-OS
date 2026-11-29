"use client";

import type { ReactNode } from "react";
import { RequireAuth } from "@school-os/api-client";
import { Sidebar } from "@/components/navigation/sidebar";
import { MobileHeader } from "@/components/navigation/mobile-header";
import { MobileBottomNav } from "@/components/navigation/mobile-bottom-nav";
import { GlobalHeader } from "@/components/header/global-header";
import { FullScreenLoading } from "@/components/ui/skeleton";

/**
 * Dashboard Layout (Task 1.10) — the authenticated application shell
 * every protected screen wraps itself in: Sidebar + GlobalHeader
 * (Expanded/Large tiers) OR MobileHeader + MobileBottomNav (Compact
 * tier), wrapped in RequireAuth so the entire shell is protected.
 *
 * "Every future page must plug into this layout without modification":
 * a screen imports DashboardLayout and passes its content as children.
 */
export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth fallback={<FullScreenLoading />}>
      <div className="bg-canvas flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader />
          <GlobalHeader />
          <main className="flex-1 pb-24 lg:pb-12">{children}</main>
        </div>
        <MobileBottomNav />
      </div>
    </RequireAuth>
  );
}
