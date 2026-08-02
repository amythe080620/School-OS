"use client";

import { useAuth, useHasPermission } from "@school-os/api-client";

/**
 * Branch Switcher (Task 1.10). Visible to School-level roles who oversee
 * multiple Branches (gated on "branch:read", the permission School
 * Owner/Administrator/Branch Head hold per Task 1.8's seeded
 * role-permission wiring) - a Branch-scoped user (Branch Head, per
 * 01_MASTER_HANDBOOK.md Section 12) sees their own Branch only, so a
 * switcher has nothing meaningful to offer them beyond "branch:read"
 * gating what's shown, consistent with 03_DATABASE_ARCHITECTURE.md
 * Section 1.4's ownership model.
 *
 * Same honesty as SchoolSwitcher: no Branch-listing endpoint exists yet
 * (School & Branch Management module scope, explicitly excluded) - this
 * is the complete UI shell, inert until that endpoint exists.
 */
export function BranchSwitcher() {
  const { state } = useAuth();
  const canReadBranches = useHasPermission("branch:read");

  if (state.status !== "authenticated" || !canReadBranches) {
    return null;
  }

  return (
    <button
      type="button"
      disabled
      title="Branch switching will be available once Branch Management is built"
      className="hidden min-h-11 items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-400 sm:flex"
    >
      🏢 All Branches
      <span aria-hidden="true">▾</span>
    </button>
  );
}
