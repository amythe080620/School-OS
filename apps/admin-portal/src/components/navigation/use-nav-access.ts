"use client";

import { useCallback } from "react";
import { useAuth } from "@school-os/api-client";
import type { NavGroup, NavItem } from "./nav-config";

/**
 * Permission filter for navigation surfaces. Same rule as
 * useHasPermission (packages/api-client): Super Admin sees everything,
 * otherwise the caller must hold the item's permission. Lets a surface
 * drop whole groups whose items are all hidden (a hook-per-item approach
 * can't, since a group header would still render empty).
 */
export function useNavAccess() {
  const { state } = useAuth();

  const canSee = useCallback(
    (item: NavItem) => {
      if (!item.requiredPermission) return true;
      if (state.status !== "authenticated") return false;
      return state.session.isSuperAdmin || state.permissions.has(item.requiredPermission);
    },
    [state],
  );

  const visibleGroups = useCallback(
    (groups: NavGroup[]) =>
      groups
        .map((group) => ({ ...group, items: group.items.filter(canSee) }))
        .filter((group) => group.items.length > 0),
    [canSee],
  );

  return { canSee, visibleGroups };
}
