import { pgTable, uuid, text, timestamp, unique, index, boolean } from "drizzle-orm/pg-core";
import { school } from "./platform";
import { userAccount, permission } from "./identity";

/**
 * RBAC Extension — Permission Groups (Task 1.8).
 *
 * NOT a new Role concept. 01_MASTER_HANDBOOK.md Section 12 fixes exactly
 * 8 Roles as a closed set, "not extensible by individual Schools without
 * a formal handbook amendment." Task 1.8 requested "Accountant" and
 * "Reception" roles, plus "Permission groups" and "Custom roles" as
 * separate features - these are reconciled here as ONE mechanism:
 * Permission Groups are named, reusable bundles of Permissions, assignable
 * to any user IN ADDITION TO their fixed Role's own permissions
 * (permission inheritance: role permissions UNION assigned group
 * permissions). "Accountant" and "Reception" are seeded as Permission
 * Groups (seed/permission-groups.ts), never as Role rows - this is what
 * "Custom Roles" means within this architecture's fixed-Role model: a
 * School composes a custom permission bundle, it does not invent a new
 * Role.
 *
 * Same nullable-schoolId default/override ownership pattern already
 * established for feature_flag and notification_template
 * (03_DATABASE_ARCHITECTURE.md Section 4's Shared Reference Data category):
 * schoolId null = a Platform-defined default group (e.g., "Accountant"),
 * schoolId set = a School's own custom group.
 */
export const permissionGroup = pgTable(
  "permission_group",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    isSystemDefault: boolean("is_system_default").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    unique("permission_group_key_school_unique").on(table.key, table.schoolId),
    index("permission_group_school_id_idx").on(table.schoolId),
  ],
).enableRLS();

/** Which Permissions belong to a Permission Group. */
export const permissionGroupPermission = pgTable(
  "permission_group_permission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    permissionGroupId: uuid("permission_group_id")
      .notNull()
      .references(() => permissionGroup.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permission.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("permission_group_permission_unique").on(table.permissionGroupId, table.permissionId),
    index("permission_group_permission_permission_id_idx").on(table.permissionId),
  ],
).enableRLS();

/**
 * Which users have a Permission Group assigned, on top of their Role.
 * schoolId denormalized from user_account.school_id, same RLS-performance
 * rationale already documented for user_role in identity.ts.
 */
export const userPermissionGroup = pgTable(
  "user_permission_group",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    permissionGroupId: uuid("permission_group_id")
      .notNull()
      .references(() => permissionGroup.id, { onDelete: "cascade" }),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    unique("user_permission_group_unique").on(table.userId, table.permissionGroupId),
    index("user_permission_group_school_id_idx").on(table.schoolId),
    index("user_permission_group_user_id_idx").on(table.userId),
  ],
).enableRLS();
