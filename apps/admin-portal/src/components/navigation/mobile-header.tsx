"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand";
import { IconMenu, IconMoon, IconSun } from "@/components/ui/icons";
import { NotificationBell } from "@/components/header/notification-bell";
import { useTheme } from "@/components/theme-provider";
import { MobileDrawer } from "./mobile-drawer";

/**
 * Mobile Header (Task 1.10). Visible only below lg: (05_UI_UX_DESIGN_SYSTEM.md
 * Section 19: at Compact tier, top navigation is minimal, ceding primary
 * navigation to Bottom Navigation). Owns the Mobile Drawer's open state.
 */
function MobileThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="border-line bg-surface-2 text-ink-2 flex h-10 w-10 items-center justify-center rounded-xl border"
    >
      {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
    </button>
  );
}

export function MobileHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="glass border-line sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b px-4 lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="text-ink-2 hover:bg-surface-3 flex h-10 w-10 items-center justify-center rounded-xl transition"
          >
            <IconMenu size={21} />
          </button>
          <Link href="/dashboard" aria-label="School OS dashboard" className="min-w-0">
            <BrandLogo />
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <MobileThemeToggle />
          <NotificationBell />
        </div>
      </header>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
