"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Mobile Bottom Navigation (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md
 * Section 20: "the primary navigation mechanism at Compact tier").
 * Hidden at lg: and above, where Sidebar (navigation/sidebar.tsx) takes
 * over - the two are mutually exclusive by breakpoint, never both visible
 * (Section 6's fixed navigation-per-tier principle).
 *
 * A small, fixed set of top-level destinations only (Section 20: "never
 * used for more items than can be comfortably distinguished and reached
 * with one hand") - the same minimal set as Sidebar's NAV_ITEMS, kept in
 * sync manually since Task 1.10 has too few real destinations yet to
 * justify extracting a shared config (YAGNI - the moment a third
 * navigation surface needs this list, extraction becomes worthwhile).
 */
const BOTTOM_NAV_ITEMS = [
  { label: "Home", href: "/dashboard", icon: "🏠" },
  { label: "Account", href: "/account", icon: "👤" },
  { label: "Sessions", href: "/account/sessions", icon: "💻" },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-neutral-200 bg-white lg:hidden"
    >
      {BOTTOM_NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-11 flex-1 flex-col items-center gap-0.5 py-2 text-xs ${
              isActive ? "text-neutral-900" : "text-neutral-500"
            }`}
          >
            <span aria-hidden="true" className="text-base">
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
