"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@school-os/api-client";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/brand";
import { IconLogOut, IconPanelLeft, IconStar } from "@/components/ui/icons";
import { useIdentity } from "@/components/use-identity";
import { NAV_GROUPS, NAV_ITEMS, findActiveHref, type NavItem } from "./nav-config";
import { useNavAccess } from "./use-nav-access";

/**
 * Desktop Sidebar (Task 1.10). Hidden below the Expanded tier
 * (05_UI_UX_DESIGN_SYSTEM.md Section 3) - Bottom Navigation is the
 * primary navigation mechanism at Compact tier instead (Section 20).
 *
 * THERAY rail: grouped sections, spectrum-gradient active pill, pinned
 * (favorites) and recent pages, collapsible to an icon rail, and the
 * signed-in user card anchored at the bottom. Navigation content comes
 * from nav-config.ts (shared with the mobile surfaces) and is
 * permission-filtered by useNavAccess.
 */

const RECENT_STORAGE_KEY = "school-os:recent-pages";
const FAVORITES_STORAGE_KEY = "school-os:favorite-pages";
const COLLAPSED_STORAGE_KEY = "school-os:sidebar-collapsed";
const MAX_RECENT = 4;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable - the feature simply doesn't persist.
  }
}

function useRecentPages(activeHref: string | null) {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    const stored = readJson<string[]>(RECENT_STORAGE_KEY, []);
    const updated = activeHref
      ? [activeHref, ...stored.filter((h) => h !== activeHref)].slice(0, MAX_RECENT + 1)
      : stored;
    writeJson(RECENT_STORAGE_KEY, updated);
    // Deferred (react-hooks/set-state-in-effect): the storage write above
    // is the effect's real work; this only mirrors it into render state.
    Promise.resolve().then(() => {
      setRecent(updated.filter((h) => h !== activeHref));
    });
  }, [activeHref]);

  return recent;
}

function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    const stored = readJson<string[]>(FAVORITES_STORAGE_KEY, []);
    Promise.resolve().then(() => setFavorites(stored));
  }, []);

  function toggleFavorite(href: string) {
    setFavorites((prev) => {
      const next = prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href];
      writeJson(FAVORITES_STORAGE_KEY, next);
      return next;
    });
  }

  return { favorites, toggleFavorite };
}

function useCollapsed() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = readJson<boolean>(COLLAPSED_STORAGE_KEY, false);
    Promise.resolve().then(() => setCollapsed(stored));
  }, []);

  function toggle() {
    setCollapsed((c) => {
      writeJson(COLLAPSED_STORAGE_KEY, !c);
      return !c;
    });
  }

  return { collapsed, toggle };
}

function NavLink({
  item,
  isActive,
  collapsed,
  isFavorite,
  onToggleFavorite,
}: {
  item: NavItem;
  isActive: boolean;
  collapsed: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (href: string) => void;
}) {
  const Icon = item.icon;

  return (
    <div className="group/nav relative">
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        title={collapsed ? item.label : undefined}
        className={cn(
          "relative flex min-h-9 items-center gap-3 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-150",
          collapsed && "justify-center px-0",
          isActive
            ? "bg-brand-soft text-ink font-semibold"
            : "text-ink-2 hover:bg-surface-3 hover:text-ink",
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="bg-brand-gradient absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-full"
          />
        )}
        <Icon
          size={17}
          className={cn(
            "shrink-0 transition-colors",
            isActive ? "text-brand-ink" : "text-ink-3 group-hover/nav:text-ink-2",
          )}
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
      {!collapsed && onToggleFavorite && (
        <button
          type="button"
          onClick={() => onToggleFavorite(item.href)}
          aria-label={isFavorite ? `Unpin ${item.label}` : `Pin ${item.label}`}
          aria-pressed={isFavorite}
          className={cn(
            "absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg opacity-0 transition group-hover/nav:opacity-100 focus-visible:opacity-100",
            isActive
              ? "text-ink-3 hover:bg-surface hover:text-warning"
              : "text-ink-3 hover:bg-surface-2 hover:text-warning",
            isFavorite && !isActive && "text-warning",
          )}
        >
          <IconStar size={14} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}
    </div>
  );
}

function SectionLabel({ collapsed, children }: { collapsed: boolean; children: string }) {
  if (collapsed) return <div className="bg-line mx-auto my-3 h-px w-8" aria-hidden="true" />;
  return (
    <h2 className="text-ink-3 mt-4 mb-1 px-3 text-[10.5px] font-semibold tracking-[0.12em] uppercase">
      {children}
    </h2>
  );
}

function SidebarUserCard({ collapsed }: { collapsed: boolean }) {
  const { state, logout } = useAuth();
  const me = useIdentity();
  if (state.status !== "authenticated") return null;

  const role = me.role;

  return (
    <div className="border-line border-t p-3">
      <div
        className={cn(
          "border-line bg-surface flex items-center gap-2.5 rounded-xl border p-2",
          collapsed && "flex-col p-2",
        )}
      >
        <span className="bg-brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white">
          {me.initials}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-ink truncate text-[13px] font-semibold">{me.name}</p>
            <p className="text-ink-3 truncate text-xs">{role}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Sign out"
          title="Sign out"
          className="text-ink-3 hover:bg-danger-soft hover:text-danger flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition"
        >
          <IconLogOut size={17} />
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname);
  const { collapsed, toggle } = useCollapsed();
  const recent = useRecentPages(activeHref);
  const { favorites, toggleFavorite } = useFavorites();
  const { canSee, visibleGroups } = useNavAccess();

  const pinned = NAV_ITEMS.filter((item) => favorites.includes(item.href) && canSee(item));
  const recentItems = recent
    .map((href) => NAV_ITEMS.find((item) => item.href === href))
    .filter((item): item is NavItem => Boolean(item) && canSee(item as NavItem))
    .slice(0, MAX_RECENT);

  return (
    <aside
      className={cn(
        "border-line bg-rail sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 lg:flex",
        collapsed ? "w-[84px]" : "w-[276px]",
      )}
      aria-label="Main navigation"
    >
      <div
        className={cn(
          "border-line flex h-14 shrink-0 items-center gap-2 border-b px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <Link href="/dashboard" aria-label="School OS dashboard" className="min-w-0">
          <BrandLogo collapsed={collapsed} />
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="text-ink-3 hover:bg-surface-3 hover:text-ink flex h-9 w-9 items-center justify-center rounded-xl transition"
          >
            <IconPanelLeft size={18} />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="text-ink-3 hover:bg-surface-3 hover:text-ink mx-auto mt-3 flex h-9 w-9 items-center justify-center rounded-xl transition"
        >
          <IconPanelLeft size={18} className="rotate-180" />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {!collapsed && pinned.length > 0 && (
          <>
            <SectionLabel collapsed={collapsed}>Pinned</SectionLabel>
            <div className="space-y-0.5">
              {pinned.map((item) => (
                <NavLink
                  key={`pinned-${item.href}`}
                  item={item}
                  isActive={false}
                  collapsed={collapsed}
                  isFavorite
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </>
        )}

        {visibleGroups(NAV_GROUPS).map((group) => (
          <div key={group.label}>
            <SectionLabel collapsed={collapsed}>{group.label}</SectionLabel>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  isActive={activeHref === item.href}
                  collapsed={collapsed}
                  isFavorite={favorites.includes(item.href)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </div>
        ))}

        {!collapsed && recentItems.length > 0 && (
          <>
            <SectionLabel collapsed={collapsed}>Recent</SectionLabel>
            <div className="space-y-0.5">
              {recentItems.map((item) => (
                <NavLink
                  key={`recent-${item.href}`}
                  item={item}
                  isActive={false}
                  collapsed={collapsed}
                />
              ))}
            </div>
          </>
        )}
      </nav>

      <SidebarUserCard collapsed={collapsed} />
    </aside>
  );
}
