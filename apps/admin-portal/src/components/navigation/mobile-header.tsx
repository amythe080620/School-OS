"use client";

import { useState } from "react";
import Link from "next/link";
import { MobileDrawer } from "./mobile-drawer";

/**
 * Mobile Header (Task 1.10). Visible only below lg: (05_UI_UX_DESIGN_SYSTEM.md
 * Section 19: "at Compact tier, top navigation is minimal, ceding primary
 * navigation to the Bottom Navigation pattern"). Owns the Mobile Drawer's
 * open/close state, since the drawer's trigger lives here.
 */
export function MobileHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="flex min-h-11 items-center justify-between border-b border-neutral-200 bg-white px-4 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="min-h-11 min-w-11 text-neutral-700"
        >
          ☰
        </button>
        <Link href="/dashboard" className="text-base font-semibold text-neutral-900">
          School OS
        </Link>
        <span className="min-h-11 min-w-11" aria-hidden="true" />
      </header>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
