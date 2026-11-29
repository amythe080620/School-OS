"use client";

import { useAuth } from "@school-os/api-client";
import { IconSchool } from "@/components/ui/icons";

/**
 * School scope indicator (Task 1.10's "Organization Switcher"). Visible
 * only to Super Admin, whose session spans every School. Shown as a scope
 * chip rather than a dropdown: the API resolves tenant context from the
 * session itself, so there is no "act as School X" switch to offer yet -
 * the chip honestly communicates the current scope instead of rendering
 * a disabled control.
 */
export function SchoolSwitcher() {
  const { state } = useAuth();

  if (state.status !== "authenticated" || !state.session.isSuperAdmin) {
    return null;
  }

  return (
    <span
      title="You are viewing data across every School on the platform"
      className="border-line bg-surface-2 text-ink-2 hidden h-10 items-center gap-2 rounded-xl border px-3 text-xs font-semibold 2xl:flex"
    >
      <span className="relative flex h-2 w-2">
        <span className="bg-success absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" />
        <span className="bg-success relative inline-flex h-2 w-2 rounded-full" />
      </span>
      <IconSchool size={15} className="text-ink-3" />
      All schools
    </span>
  );
}
