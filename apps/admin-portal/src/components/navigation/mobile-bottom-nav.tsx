"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  IconBell,
  IconDashboard,
  IconGraduation,
  IconPresentation,
  IconUser,
} from "@/components/ui/icons";
import { findActiveHref } from "./nav-config";

/**
 * Mobile Bottom Navigation (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md
 * Section 20: "the primary navigation mechanism at Compact tier").
 * Hidden at lg: and above, where the Sidebar takes over. A small, fixed
 * set of thumb-reachable destinations (every other screen lives in the
 * Mobile Drawer); none of these need a permission gate.
 */
const BOTTOM_NAV_ITEMS = [
  { label: "Home", href: "/dashboard", icon: IconDashboard },
  { label: "Students", href: "/students", icon: IconGraduation },
  { label: "Teachers", href: "/teachers", icon: IconPresentation },
  { label: "Alerts", href: "/notifications", icon: IconBell },
  { label: "Account", href: "/account", icon: IconUser },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname);

  return (
    <nav
      aria-label="Primary navigation"
      className="glass border-line fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {BOTTOM_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          activeHref === item.href ||
          (item.href === "/account" && activeHref?.startsWith("/account/") === true);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
              isActive ? "text-brand-ink" : "text-ink-3",
            )}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="bg-brand-gradient absolute top-0 h-[3px] w-10 rounded-b-full"
              />
            )}
            <span
              className={cn(
                "flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                isActive && "bg-brand-soft",
              )}
            >
              <Icon size={20} />
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
