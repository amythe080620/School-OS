import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  integer,
  pgEnum,
  check,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Cluster A — Platform & Tenancy (03_DATABASE_ARCHITECTURE.md Section 3.2)
 *
 * "school" is the single entity matching the locked design's
 * "School (Organization)" — Task 1.6 requested "Organization" and "School"
 * as separate items, which would introduce a third tenancy level and
 * contradict Section 1.4's fixed two-level model (School -> Branch) and
 * the Glossary's "School is the sole tenant boundary." Resolved by
 * building exactly what is locked: one table. See Task 1.6 report for the
 * full explanation.
 */

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trial",
  "active",
  "suspended",
  "cancelled",
]);

/**
 * THE tenant boundary (03_DATABASE_ARCHITECTURE.md Section 1.3). Every
 * School-owned and Branch-owned table below carries a non-nullable
 * school_id foreign key back to this table (Section 5.1) - RLS policies on
 * every such table key on this same column.
 */
export const school = pgTable(
  "school",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    subscriptionStatus: subscriptionStatusEnum("subscription_status").notNull().default("trial"),

    // Task 2.1 additions: School Management's Contact Information, Address,
    // and Logo Upload requirements. Placed on "school" (identity/profile
    // data) rather than "school_settings" (operational preferences) -
    // continuing the separation Task 1.6 already established between the
    // two tables.
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    postalCode: text("postal_code"),
    country: text("country"),
    // Not a Drizzle .references() call - file_reference (schema/integrity.ts)
    // already references school.id (school_id column), so a reference back
    // here would create the same circular-import problem documented for
    // user_account.avatarFileId (schema/identity.ts) - the actual FK
    // constraint is added via raw SQL in migrate.ts, identical pattern.
    logoFileId: uuid("logo_file_id"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [index("school_subscription_status_idx").on(table.subscriptionStatus)],
).enableRLS();

/**
 * Intra-tenant scope, never an isolation boundary in its own right
 * (03_DATABASE_ARCHITECTURE.md Section 1.3). Every Branch belongs to
 * exactly one School.
 */
export const branchStatusEnum = pgEnum("branch_status", ["active", "inactive"]);

export const branch = pgTable(
  "branch",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    status: branchStatusEnum("status").notNull().default("active"),

    // Task 2.2 additions, mirroring school's Task 2.1 fields exactly.
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    addressLine1: text("address_line1"),
    addressLine2: text("address_line2"),
    city: text("city"),
    state: text("state"),
    postalCode: text("postal_code"),
    country: text("country"),
    timezone: text("timezone"),
    workingHoursStart: text("working_hours_start"),
    workingHoursEnd: text("working_hours_end"),
    // Same circular-import workaround as school.logoFileId - FK added via
    // raw SQL in migrate.ts.
    logoFileId: uuid("logo_file_id"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("branch_school_id_idx").on(table.schoolId),
    // Composite: the most frequent real query shape - "list Branches for
    // my School" - per 03_DATABASE_ARCHITECTURE.md Section 6.1.
    index("branch_school_id_code_idx").on(table.schoolId, table.code),
  ],
).enableRLS();

/**
 * One School Settings record per School (Section 3.2: "School --1--1--> School Settings").
 * The unique() constraint on schoolId already creates its own index.
 */
export const schoolSettings = pgTable("school_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id")
    .notNull()
    .unique()
    .references(() => school.id, { onDelete: "cascade" }),
  timezone: text("timezone").notNull().default("UTC"),
  locale: text("locale").notNull().default("en"),
  academicYearStartMonth: integer("academic_year_start_month").notNull().default(4),
  // Task 2.1 additions. academicYearEndMonth defaults to 3 (March),
  // completing the April-March academic year academicYearStartMonth's
  // own default (4) already implied. currency/dateFormat default to
  // India-oriented values consistent with the academic-year default and
  // the platform's existing Hindi/English locale support
  // (05_UI_UX_DESIGN_SYSTEM.md Section 39) - a School can change either
  // via this same settings screen.
  academicYearEndMonth: integer("academic_year_end_month").notNull().default(3),
  currency: text("currency").notNull().default("INR"),
  dateFormat: text("date_format").notNull().default("DD/MM/YYYY"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by"),
}).enableRLS();

/**
 * Platform-owned singleton (03_DATABASE_ARCHITECTURE.md Section 5). The
 * CHECK constraint pins the primary key to one fixed, well-known UUID,
 * making a second row structurally impossible rather than only
 * conventionally discouraged.
 */
export const PLATFORM_SETTINGS_SINGLETON_ID = "00000000-0000-0000-0000-000000000001" as const;

export const platformSettings = pgTable(
  "platform_settings",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`'00000000-0000-0000-0000-000000000001'`),
    platformName: text("platform_name").notNull().default("School OS"),
    supportEmail: text("support_email"),
    maintenanceMode: boolean("maintenance_mode").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    check("platform_settings_singleton", sql`${table.id} = '00000000-0000-0000-0000-000000000001'`),
  ],
).enableRLS();
