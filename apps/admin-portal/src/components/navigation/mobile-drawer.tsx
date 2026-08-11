"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sheet } from "@/components/ui/sheet";
import { useHasPermission } from "@school-os/api-client";

/**
 * Mobile Slide Drawer (Task 1.10) — the full navigation menu (more
 * destinations than Bottom Navigation's minimal set can hold), opened via
 * Mobile Header's menu button. Built on the Sheet primitive
 * (components/ui/sheet.tsx) rather than a separate implementation - this
 * IS Sheet's documented navigation use case, per sheet.tsx's own
 * docblock.
 *
 * DRAWER_ITEMS previously covered Account-family routes only (accurate
 * at Task 1.10) and had no permission gating at all - fixed post-Phase-8
 * alongside the same gap in navigation/sidebar.tsx (see that file's
 * docblock for the full explanation). Item list and permission keys are
 * kept in sync with Sidebar's NAV_ITEMS by hand (same YAGNI rationale as
 * mobile-bottom-nav.tsx - not worth extracting a shared config for two
 * consumers yet).
 */
interface DrawerItem {
  label: string;
  href: string;
  requiredPermission?: string;
}

const DRAWER_ITEMS: DrawerItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Schools", href: "/schools" },
  { label: "Branches", href: "/branches" },
  { label: "Academic Sessions", href: "/academic-sessions" },
  { label: "Classes", href: "/classes" },
  { label: "Sections", href: "/sections" },
  { label: "Subjects", href: "/subjects" },
  { label: "Teachers", href: "/teachers" },
  { label: "Students", href: "/students" },
  { label: "Parents", href: "/parents" },
  { label: "Users", href: "/users", requiredPermission: "user:read" },
  { label: "Attendance", href: "/attendance", requiredPermission: "attendance:read" },
  { label: "Exams", href: "/exams", requiredPermission: "exam:read" },
  { label: "Homework", href: "/homework", requiredPermission: "homework:read" },
  { label: "Announcements", href: "/announcements", requiredPermission: "announcement:read" },
  { label: "Notifications", href: "/notifications" },
  { label: "Fee Structures", href: "/finance/fee-structures", requiredPermission: "fee:read" },
  { label: "Invoices & Payments", href: "/finance/invoices", requiredPermission: "fee:read" },
  { label: "Reports", href: "/reports", requiredPermission: "report:read" },
  { label: "My Account", href: "/account" },
  { label: "Change Password", href: "/account/change-password" },
  { label: "Preferences", href: "/account/preferences" },
  { label: "Active Sessions", href: "/account/sessions" },
];

function DrawerLink({
  item,
  isActive,
  onClose,
}: {
  item: DrawerItem;
  isActive: boolean;
  onClose: () => void;
}) {
  const allowed = useHasPermission(item.requiredPermission ?? "");
  if (item.requiredPermission && !allowed) return null;

  return (
    <Link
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
}

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <Sheet open={open} onClose={onClose} title="Menu" side="left">
      <nav aria-label="Mobile navigation" className="space-y-1">
        {DRAWER_ITEMS.map((item) => (
          <DrawerLink
            key={item.href}
            item={item}
            isActive={pathname === item.href}
            onClose={onClose}
          />
        ))}
      </nav>
    </Sheet>
  );
}
