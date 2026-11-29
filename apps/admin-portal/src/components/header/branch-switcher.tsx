"use client";

import { useAuth } from "@school-os/api-client";
import { IconBuilding } from "@/components/ui/icons";

/**
 * Branch scope indicator (Task 1.10). For School-scoped users only: shows
 * whether the session is pinned to one Branch (Branch Head) or spans the
 * whole School. Same honesty as SchoolSwitcher - the session decides the
 * scope, so this is an indicator, not a disabled switcher.
 */
export function BranchSwitcher() {
  const { state } = useAuth();

  if (state.status !== "authenticated" || state.session.isSuperAdmin || !state.session.schoolId) {
    return null;
  }

  const branchScoped = Boolean(state.session.branchId);

  return (
    <span
      title={
        branchScoped ? "Your access is scoped to one Branch" : "You see every Branch of your School"
      }
      className="border-line bg-surface-2 text-ink-2 hidden h-10 items-center gap-2 rounded-xl border px-3 text-xs font-semibold 2xl:flex"
    >
      <IconBuilding size={15} className="text-ink-3" />
      {branchScoped ? "My branch" : "All branches"}
    </span>
  );
}
