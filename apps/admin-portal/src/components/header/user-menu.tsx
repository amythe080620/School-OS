"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import {
  IconChevronDown,
  IconLogOut,
  IconMonitor,
  IconSliders,
  IconUser,
  type IconComponent,
} from "@/components/ui/icons";
import { displayName, initials, roleLabel } from "@/lib/identity";
import { cn } from "@/lib/utils";

/**
 * User Menu (Task 1.10). Wired to useAuth() for identity/logout and links
 * to the real account destinations (Task 1.9).
 */
const LINKS: Array<{ href: string; label: string; icon: IconComponent }> = [
  { href: "/account", label: "My Account", icon: IconUser },
  { href: "/account/preferences", label: "Preferences", icon: IconSliders },
  { href: "/account/sessions", label: "Active Sessions", icon: IconMonitor },
];

export function UserMenu() {
  const { state, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (state.status !== "authenticated") return null;

  const email = state.session.userEmail;
  const role = roleLabel(state.session.isSuperAdmin, state.roles);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "hover:bg-surface-3 flex h-11 items-center gap-2.5 rounded-xl py-1 pr-2 pl-1 text-left transition",
          open && "bg-surface-3",
        )}
      >
        <span
          aria-hidden="true"
          className="bg-brand-gradient shadow-glow flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white"
        >
          {initials(email)}
        </span>
        <span className="hidden min-w-0 flex-col leading-tight xl:flex">
          <span className="text-ink max-w-[160px] truncate text-sm font-bold">
            {displayName(email)}
          </span>
          <span className="text-ink-3 text-[11px] font-medium">{role}</span>
        </span>
        <IconChevronDown
          size={15}
          className={cn("text-ink-3 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-up border-line bg-elevated shadow-pop absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border"
        >
          <div className="bg-soft-gradient border-line border-b px-4 py-3.5">
            <p className="text-ink truncate text-sm font-bold">{displayName(email)}</p>
            <p className="text-ink-2 truncate text-xs">{email}</p>
            <span className="border-brand/25 bg-brand-soft text-brand-ink mt-2 inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-wide uppercase">
              {role}
            </span>
          </div>
          <div className="p-1.5">
            {LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="text-ink-2 hover:bg-surface-3 hover:text-ink flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition"
                >
                  <Icon size={17} className="text-ink-3" />
                  {link.label}
                </Link>
              );
            })}
          </div>
          <div className="border-line border-t p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => void logout()}
              className="text-danger hover:bg-danger-soft flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition"
            >
              <IconLogOut size={17} />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
