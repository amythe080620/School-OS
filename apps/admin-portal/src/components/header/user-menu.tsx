"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@school-os/api-client";

/**
 * User Menu (Task 1.10). Genuinely wired to Task 1.7/1.9's real
 * infrastructure - useAuth() for identity/logout, links to the real
 * Profile Shortcut destination (/account, Task 1.9). Not a UI shell like
 * Global Search/Notification Bell above, since the underlying data
 * (who is logged in, their email) already exists.
 */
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
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (state.status !== "authenticated") return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-neutral-700 hover:bg-neutral-100"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-xs text-white"
        >
          {state.session.userEmail.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden sm:inline">{state.session.userEmail}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-48 rounded-md border border-neutral-200 bg-white py-1 shadow-lg"
        >
          <Link
            href="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block min-h-11 px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            My Account
          </Link>
          <Link
            href="/account/preferences"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block min-h-11 px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            Preferences
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => void logout()}
            className="block min-h-11 w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-neutral-100"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
