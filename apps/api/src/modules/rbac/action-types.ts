/**
 * Action-level permission vocabulary (Task 1.8).
 *
 * The full set of action types this architecture recognizes for a
 * resource:action permission key (e.g. "school:create"). Only "create",
 * "read", "update", "delete" have concrete permissions actually seeded
 * for any resource yet (packages/database/src/seed/platform-roles.ts's
 * seedActionLevelPermissions) - "export" and "approve" are reserved here
 * as a type-level vocabulary so a future module (e.g., exporting an
 * attendance report, approving a fee waiver) can construct a
 * correctly-shaped permission key without inventing a new convention,
 * without this task fabricating permissions for features that don't
 * exist yet (YAGNI, 06_DEVELOPMENT_RULES.md Section 21).
 */
export const PERMISSION_ACTIONS = [
  "create",
  "read",
  "update",
  "delete",
  "export",
  "approve",
] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

/** Builds a resource:action permission key using the shared, single convention. */
export function permissionKey(resource: string, action: PermissionAction): string {
  return `${resource}:${action}`;
}
