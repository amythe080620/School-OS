import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../schema";

/**
 * Seeds the 8 fixed Roles defined in 01_MASTER_HANDBOOK.md Section 12 -
 * these are platform-owned and never created ad hoc
 * (03_DATABASE_ARCHITECTURE.md Section 3.3). Idempotent: uses
 * ON CONFLICT DO NOTHING on the unique `name` column, safe to run more
 * than once (04_API_STANDARDS.md Section 20's idempotency principle
 * applied to seed data).
 */
export const seedPlatformRoles = async (db: PostgresJsDatabase<typeof schema>): Promise<void> => {
  await db
    .insert(schema.role)
    .values([
      {
        name: "super_admin",
        displayName: "Super Admin",
        description: "Platform operator, oversees all Schools.",
      },
      {
        name: "school_owner",
        displayName: "School Owner / Director",
        description: "Highest authority within a single School tenant.",
      },
      {
        name: "school_administrator",
        displayName: "School Administrator",
        description: "Manages School-wide configuration and operations.",
      },
      {
        name: "branch_head",
        displayName: "Branch Head / Principal",
        description: "Manages operations for a specific Branch.",
      },
      {
        name: "teacher",
        displayName: "Teacher / Academic Staff",
        description: "Delivers academic content, manages classes, attendance, grading.",
      },
      {
        name: "non_teaching_staff",
        displayName: "Non-Teaching Staff",
        description: "Supports administrative, operational, or support functions.",
      },
      {
        name: "student",
        displayName: "Student",
        description: "Consumes academic content, views personal records and schedules.",
      },
      {
        name: "parent",
        displayName: "Parent / Guardian",
        description: "Monitors their child/children's academic and administrative information.",
      },
    ])
    .onConflictDoNothing({ target: schema.role.name });
};

/**
 * Seeds a minimal Permission set scoped strictly to what Phase 1 itself
 * implements (Platform Administration, School & Branch Management,
 * User & Role Management, per 01_MASTER_HANDBOOK.md Section 14) - not a
 * fabricated, comprehensive permission catalog for modules that don't
 * exist yet (06_DEVELOPMENT_RULES.md Section 21, YAGNI). Expanded as each
 * later Business Module is actually built.
 */
export const seedPlatformPermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  await db
    .insert(schema.permission)
    .values([
      {
        key: "platform:manage_schools",
        description: "Onboard, suspend, and manage School tenants.",
      },
      { key: "school:manage_branches", description: "Create and manage Branches within a School." },
      {
        key: "school:manage_users",
        description: "Invite, edit, and manage Users within a School.",
      },
      { key: "school:manage_settings", description: "Edit School-level configuration." },
    ])
    .onConflictDoNothing({ target: schema.permission.key });
};

/**
 * Wires the minimal Phase 1 Role-Permission assignments: super_admin gets
 * platform:manage_schools; school_owner and school_administrator get the
 * three school:* permissions. Every other Role has zero permissions in
 * Phase 1 by design - no other Business Module exists for them to act on
 * yet.
 */
export const seedPlatformRolePermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  const roles = await db.select().from(schema.role);
  const permissions = await db.select().from(schema.permission);

  const roleByName = new Map(roles.map((r) => [r.name, r]));
  const permByKey = new Map(permissions.map((p) => [p.key, p]));

  const superAdmin = roleByName.get("super_admin");
  const schoolOwner = roleByName.get("school_owner");
  const schoolAdmin = roleByName.get("school_administrator");
  const manageSchools = permByKey.get("platform:manage_schools");
  const manageBranches = permByKey.get("school:manage_branches");
  const manageUsers = permByKey.get("school:manage_users");
  const manageSettings = permByKey.get("school:manage_settings");

  if (
    !superAdmin ||
    !schoolOwner ||
    !schoolAdmin ||
    !manageSchools ||
    !manageBranches ||
    !manageUsers ||
    !manageSettings
  ) {
    throw new Error(
      "seedPlatformRolePermissions: expected roles/permissions missing - run seedPlatformRoles and seedPlatformPermissions first.",
    );
  }

  await db
    .insert(schema.rolePermission)
    .values([
      { roleId: superAdmin.id, permissionId: manageSchools.id },
      { roleId: schoolOwner.id, permissionId: manageBranches.id },
      { roleId: schoolOwner.id, permissionId: manageUsers.id },
      { roleId: schoolOwner.id, permissionId: manageSettings.id },
      { roleId: schoolAdmin.id, permissionId: manageBranches.id },
      { roleId: schoolAdmin.id, permissionId: manageUsers.id },
      { roleId: schoolAdmin.id, permissionId: manageSettings.id },
    ])
    .onConflictDoNothing({
      target: [schema.rolePermission.roleId, schema.rolePermission.permissionId],
    });
};
