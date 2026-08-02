"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sheet } from "@/components/ui/sheet";

/**
 * Mobile Slide Drawer (Task 1.10) — the full navigation menu (more
 * destinations than Bottom Navigation's minimal set can hold), opened via
 * Mobile Header's menu button. Built on the Sheet primitive
 * (components/ui/sheet.tsx) rather than a separate implementation - this
 * IS Sheet's documented navigation use case, per sheet.tsx's own
 * docblock.
 */
const DRAWER_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "My Account", href: "/account" },
  { label: "Change Password", href: "/account/change-password" },
  { label: "Preferences", href: "/account/preferences" },
  { label: "Active Sessions", href: "/account/sessions" },
];

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <Sheet open={open} onClose={onClose} title="Menu" side="left">
      <nav aria-label="Mobile navigation" className="space-y-1">
        {DRAWER_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              aria-current={isActive ? "page" : undefined}
              className={`block min-h-11 rounded-md px-3 py-2 text-sm ${
                isActive ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </Sheet>
  );
}
