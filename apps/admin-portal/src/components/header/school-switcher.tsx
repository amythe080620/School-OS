"use client";

import { useAuth } from "@school-os/api-client";

/**
 * School Switcher (Task 1.10's "Organization Switcher" - "Organization"
 * and "School" are the same entity per the Task 1.6 architecture
 * resolution, so this is named for the actual locked term). Visible only
 * to Super Admin (03_DATABASE_ARCHITECTURE.md Section 5.4's cross-tenant
 * visibility being exclusive to that role) - an ordinary School-scoped
 * user belongs to exactly one School and has nothing to switch between.
 *
 * Honestly not wired to real data: listing every School the platform has
 * onboarded is exactly what the (explicitly excluded) School Management
 * module's own listing endpoint would provide - building a one-off
 * `/v1/schools` endpoint here to feed this dropdown would be building
 * that module's API surface through the back door. This component is
 * the complete, correct UI shell; it activates the moment that endpoint
 * exists, with no further UI work needed.
 */
export function SchoolSwitcher() {
  const { state } = useAuth();

  if (state.status !== "authenticated" || !state.session.isSuperAdmin) {
    return null;
  }

  return (
    <button
      type="button"
      disabled
      title="School switching will be available once School Management is built"
      className="hidden min-h-11 items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-400 sm:flex"
    >
      🏫 All Schools
      <span aria-hidden="true">▾</span>
    </button>
  );
}
