import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../schema";

/**
 * Seeds Platform-default Permission Groups (Task 1.8).
 *
 * "Accountant" and "Reception" were requested as Roles, but
 * 01_MASTER_HANDBOOK.md Section 12 fixes exactly 8 Roles as a closed set.
 * Resolved by implementing them as Permission Groups instead - assignable
 * to any user (typically a non_teaching_staff Role holder) to grant
 * additional, named-bundle permissions on top of their Role's own, per
 * schema/rbac.ts's docblock. This is also literally what "Custom Roles"
 * means in this architecture: a School composes its own Permission Group,
 * it never gets a new Role row.
 *
 * schoolId null = Platform-default group (isSystemDefault: true),
 * available to every School, matching the seeding pattern of
 * seedPlatformRoles for consistency (idempotent, ON CONFLICT DO NOTHING).
 *
 * No permissions are actually attached to these groups yet
 * (permission_group_permission rows) - there is no Fee/Accounting module
 * (Accountant's natural permission set) or Front-Office/Admissions-intake
 * module (Reception's natural permission set) built yet
 * (07_PHASE_DEVELOPMENT_PLAN.md Phases 2 and 5 respectively). Seeding the
 * empty group now establishes the mechanism and the name without
 * fabricating permissions for modules that don't exist - attaching real
 * permissions happens when those modules are built, per YAGNI.
 */
export const seedDefaultPermissionGroups = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  await db
    .insert(schema.permissionGroup)
    .values([
      {
        key: "accountant",
        name: "Accountant",
        description:
          "Financial record-keeping permissions, assignable to Non-Teaching Staff. Permissions attached when the Fee & Finance Module (Phase 5) is built.",
        isSystemDefault: true,
      },
      {
        key: "reception",
        name: "Reception",
        description:
          "Front-office and enrollment-intake permissions, assignable to Non-Teaching Staff. Permissions attached when the relevant module is built.",
        isSystemDefault: true,
      },
    ])
    .onConflictDoNothing({ target: [schema.permissionGroup.key, schema.permissionGroup.schoolId] });
};
