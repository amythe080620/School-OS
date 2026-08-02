import { pgTable, uuid, text, boolean, timestamp, unique, index } from "drizzle-orm/pg-core";
import { school, branch } from "./platform";

/**
 * Cluster B — Identity & Access (03_DATABASE_ARCHITECTURE.md Section 3.3)
 */

/**
 * user_account.id is the SAME uuid as Supabase's auth.users.id (DEC-005:
 * Supabase Auth is the identity/token primitive; this table holds the
 * tenant/role metadata Supabase's own schema has no concept of). Not
 * declared as a Drizzle foreign key to auth.users since that table lives
 * in Supabase's managed "auth" schema, outside this migration's ownership
 * (03_DATABASE_ARCHITECTURE.md Section 9's ownership boundary) - the
 * relationship is enforced at the application layer (a user_account row is
 * only ever created immediately after a successful Supabase Auth signup,
 * using that same id).
 *
 * school_id is nullable ONLY for Super Admin accounts
 * (03_DATABASE_ARCHITECTURE.md Section 3.3: "Super Admin accounts...
 * stand outside the School ownership model entirely").
 */
export const userAccount = pgTable(
  "user_account",
  {
    id: uuid("id").primaryKey(),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").references(() => branch.id, { onDelete: "restrict" }),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    isSuperAdmin: boolean("is_super_admin").notNull().default(false),
    // Task 1.9 additions:
    // avatarFileId is intentionally NOT a Drizzle .references() call - file_reference
    // (schema/integrity.ts) already references userAccount for its uploadedBy
    // column, so a Drizzle-level reference back here would create a circular
    // TypeScript import between identity.ts and integrity.ts. The actual FK
    // constraint (ON DELETE SET NULL) is added via raw SQL in migrate.ts,
    // exactly the same workaround already used there for RLS policies -
    // the constraint is real and enforced at the database level either way.
    avatarFileId: uuid("avatar_file_id"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("user_account_school_id_idx").on(table.schoolId),
    index("user_account_branch_id_idx").on(table.branchId),
  ],
).enableRLS();

/**
 * Platform-owned, fixed set of 8 Roles (01_MASTER_HANDBOOK.md Section 12) -
 * seeded by seed/platform-roles.ts, never created ad hoc by application
 * code (03_DATABASE_ARCHITECTURE.md Section 3.3: "Role... definitions are
 * Platform-owned").
 */
export const role = pgTable("role", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  isSystemRole: boolean("is_system_role").notNull().default(true),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** Platform-owned. Seeded minimally for Phase 1's own modules; expanded as each Business Module is built. */
export const permission = pgTable("permission", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  description: text("description"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** "Role-Permission Assignment" (03_DATABASE_ARCHITECTURE.md Section 3.3). */
export const rolePermission = pgTable(
  "role_permission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permission.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("role_permission_unique").on(table.roleId, table.permissionId),
    // Reverse-lookup index: "which roles have permission X" - the unique
    // constraint above only optimizes roleId-first queries.
    index("role_permission_permission_id_idx").on(table.permissionId),
  ],
).enableRLS();

/**
 * "User-Role Assignment" (03_DATABASE_ARCHITECTURE.md Section 3.3).
 * schoolId is denormalized from user_account.school_id (populated at
 * insert time by application code, not a generated column) specifically
 * so the RLS policy on this table can filter by school_id directly without
 * a subquery join through user_account on every row-security check
 * (03_DATABASE_ARCHITECTURE.md Section 6.1's index/performance principle
 * applied to RLS policy cost, not only ordinary query cost).
 */
export const userRole = pgTable(
  "user_role",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "restrict" }),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    unique("user_role_unique").on(table.userId, table.roleId),
    index("user_role_school_id_idx").on(table.schoolId),
  ],
).enableRLS();
