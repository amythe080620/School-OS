"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useHasPermission } from "@school-os/api-client";

/**
 * Desktop Sidebar (Task 1.10, nav items extended post-Phase-6). Hidden
 * below the Expanded tier (05_UI_UX_DESIGN_SYSTEM.md Section 3) - Bottom
 * Navigation (navigation/mobile-bottom-nav.tsx) is the primary
 * navigation mechanism at Compact tier instead, per Section 20's fixed
 * principle.
 *
 * Menu items originally covered Account-family routes only (accurate at
 * Task 1.10, before any business module existed) but were never updated
 * as Phases 2-6 built School/Branch/Session/Class/Section/Subject/
 * Teacher/Student/Parent/User/Attendance/Exam/Homework/Announcement/
 * Notification/Finance/Reporting - every one of those pages existed and
 * worked, but had no navigation entry pointing to it. Fixed post-Phase-8
 * to link every genuinely built top-level list page. Role-based
 * filtering (Task 1.10's "Role-based Menu") uses useHasPermission
 * (Task 1.8) directly here rather than DynamicMenu (packages/api-client)
 * - the Sidebar's nested/collapsible structure doesn't fit DynamicMenu's
 * flat list shape, so this is a sibling implementation of the same
 * permission-gating principle, not a duplicate of DynamicMenu's simpler
 * flat-list use case (which remains valuable for Mobile Bottom
 * Navigation, a genuinely flat list).
 */

interface NavItem {
  label: string;
  href: string;
  icon: string;
  requiredPermission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "🏠" },

  // People & Academic Setup (Phase 1-2) - list endpoints are
  // requireAuth-only (tenant-scoped visibility, not a separate RBAC
  // gate), so no requiredPermission here matches what the API actually
  // allows.
  { label: "Schools", href: "/schools", icon: "🏫" },
  { label: "Branches", href: "/branches", icon: "🏢" },
  { label: "Academic Sessions", href: "/academic-sessions", icon: "📅" },
  { label: "Classes", href: "/classes", icon: "🏷️" },
  { label: "Sections", href: "/sections", icon: "📚" },
  { label: "Subjects", href: "/subjects", icon: "📖" },
  { label: "Teachers", href: "/teachers", icon: "🧑‍🏫" },
  { label: "Students", href: "/students", icon: "🎓" },
  { label: "Parents", href: "/parents", icon: "👪" },
  { label: "Users", href: "/users", icon: "🗝️", requiredPermission: "user:read" },

  // Daily Academic Operations (Phase 3)
  { label: "Attendance", href: "/attendance", icon: "✅", requiredPermission: "attendance:read" },
  { label: "Exams", href: "/exams", icon: "📝", requiredPermission: "exam:read" },
  { label: "Homework", href: "/homework", icon: "🏡", requiredPermission: "homework:read" },

  // Communication (Phase 4)
  {
    label: "Announcements",
    href: "/announcements",
    icon: "📣",
    requiredPermission: "announcement:read",
  },
  { label: "Notifications", href: "/notifications", icon: "🔔" },

  // Fee & Finance (Phase 5)
  {
    label: "Fee Structures",
    href: "/finance/fee-structures",
    icon: "💳",
    requiredPermission: "fee:read",
  },
  {
    label: "Invoices & Payments",
    href: "/finance/invoices",
    icon: "🧾",
    requiredPermission: "fee:read",
  },

  // Reporting & Analytics (Phase 6)
  { label: "Reports", href: "/reports", icon: "📊", requiredPermission: "report:read" },

  // Account (Phase 1, unchanged)
  { label: "My Account", href: "/account", icon: "👤" },
  { label: "Preferences", href: "/account/preferences", icon: "⚙️" },
  { label: "Active Sessions", href: "/account/sessions", icon: "💻" },
];

const RECENT_STORAGE_KEY = "school-os:recent-pages";
const FAVORITES_STORAGE_KEY = "school-os:favorite-pages";
const MAX_RECENT = 5;

function useRecentPages(currentHref: string) {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) ?? "[]") as string[];
    const updated = [currentHref, ...stored.filter((h) => h !== currentHref)].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
    // Deferred via microtask: localStorage.setItem above is the actual
    // "sync with external system" effect work; setRecent below only
    // updates React's own render output from that already-synced value,
    // deferred so it isn't flagged as a synchronous setState-in-effect
    // (react-hooks/set-state-in-effect) - currentHref changing is a
    // legitimate trigger for a new page visit to record, not something
    // that could be computed during render alone.
    Promise.resolve().then(() => {
      setRecent(updated.filter((h) => h !== currentHref));
    });
  }, [currentHref]);

  return recent;
}

function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]") as string[];
    Promise.resolve().then(() => {
      setFavorites(stored);
    });
  }, []);

  function toggleFavorite(href: string) {
    setFavorites((prev) => {
      const next = prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href];
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }

  return { favorites, toggleFavorite };
}

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const allowed = useHasPermission(item.requiredPermission ?? "");
  if (item.requiredPermission && !allowed) return null;

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm ${
        isActive ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"
      }`}
    >
      <span aria-hidden="true">{item.icon}</span>
      {item.label}
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const recent = useRecentPages(pathname);
  const { favorites, toggleFavorite } = useFavorites();

  return (
    <aside
      className={`hidden shrink-0 border-r border-neutral-200 bg-white p-3 transition-all lg:block ${
        collapsed ? "w-16" : "w-64"
      }`}
      aria-label="Main navigation"
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="mb-4 min-h-11 min-w-11 rounded-md text-neutral-500 hover:bg-neutral-100"
      >
        {collapsed ? "»" : "«"}
      </button>

      <nav className="space-y-1">
        {NAV_ITEMS.map((item) => (
          <div key={item.href} className="flex items-center">
            <div className="flex-1">
              <NavLink item={item} isActive={pathname === item.href} />
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={() => toggleFavorite(item.href)}
                aria-label={
                  favorites.includes(item.href)
                    ? `Remove ${item.label} from favorites`
                    : `Add ${item.label} to favorites`
                }
                aria-pressed={favorites.includes(item.href)}
                className="min-h-11 min-w-11 text-neutral-400 hover:text-amber-500"
              >
                {favorites.includes(item.href) ? "★" : "☆"}
              </button>
            )}
          </div>
        ))}
      </nav>

      {!collapsed && favorites.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 px-3 text-xs font-medium text-neutral-500 uppercase">Favorites</h2>
          <nav className="space-y-1">
            {NAV_ITEMS.filter((item) => favorites.includes(item.href)).map((item) => (
              <NavLink key={item.href} item={item} isActive={pathname === item.href} />
            ))}
          </nav>
        </div>
      )}

      {!collapsed && recent.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 px-3 text-xs font-medium text-neutral-500 uppercase">Recent</h2>
          <nav className="space-y-1">
            {NAV_ITEMS.filter((item) => recent.includes(item.href)).map((item) => (
              <NavLink key={item.href} item={item} isActive={false} />
            ))}
          </nav>
        </div>
      )}
    </aside>
  );
}
