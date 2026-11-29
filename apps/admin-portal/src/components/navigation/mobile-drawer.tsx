"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@school-os/api-client";
import { Sheet } from "@/components/ui/sheet";
import { IconLogOut } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { displayName, initials, roleLabel } from "@/lib/identity";
import { NAV_GROUPS, findActiveHref } from "./nav-config";
import { useNavAccess } from "./use-nav-access";

/**
 * Mobile Slide Drawer (Task 1.10) — the full navigation menu, opened from
 * the Mobile Header. Built on the Sheet primitive. Items come from the
 * shared nav-config (same source as the desktop Sidebar), permission-
 * filtered by useNavAccess.
 */
export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname);
  const { visibleGroups } = useNavAccess();
  const { state, logout } = useAuth();

  return (
    <Sheet open={open} onClose={onClose} title="Menu" side="left">
      {state.status === "authenticated" && (
        <div className="bg-soft-gradient border-line mb-4 flex items-center gap-3 rounded-2xl border p-3">
          <span className="bg-brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white">
            {initials(state.session.userEmail)}
          </span>
          <div className="min-w-0">
            <p className="text-ink truncate text-sm font-bold">
              {displayName(state.session.userEmail)}
            </p>
            <p className="text-ink-2 truncate text-xs">
              {roleLabel(state.session.isSuperAdmin, state.roles)}
            </p>
          </div>
        </div>
      )}

      <nav aria-label="Mobile navigation">
        {visibleGroups(NAV_GROUPS).map((group) => (
          <div key={group.label} className="mb-3">
            <h2 className="text-ink-3 mb-1 px-3 text-[10.5px] font-bold tracking-[0.14em] uppercase">
              {group.label}
            </h2>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeHref === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                      isActive
                        ? "bg-brand-gradient text-white"
                        : "text-ink-2 hover:bg-surface-3 hover:text-ink",
                    )}
                  >
                    <Icon size={18} className={isActive ? "text-white" : "text-ink-3"} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => void logout()}
        className="border-line text-danger hover:bg-danger-soft mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-sm font-semibold transition"
      >
        <IconLogOut size={18} />
        Sign out
      </button>
    </Sheet>
  );
}
