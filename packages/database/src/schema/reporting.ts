import { pgTable, uuid, text, timestamp, jsonb, boolean, index } from "drizzle-orm/pg-core";
import { school } from "./platform";

/**
 * Reporting & Analytics (Phase 6). Locked entities
 * (03_DATABASE_ARCHITECTURE.md Section 3.12, "Cluster K"): Saved Report
 * Definition, Dashboard Configuration - these are the ONLY entities this
 * module owns. Per the locked doc: "primarily a read/query layer across
 * the other clusters... it does not duplicate or own the underlying
 * business data it reports on." All actual report DATA is computed by
 * live, tenant-scoped aggregation queries in
 * apps/api/src/modules/reporting - there is no separate reporting
 * database or duplicated business tables anywhere in this schema.
 *
 * READ-OPTIMIZED PATHS: Section 6.4 calls for aggregation queries to run
 * against read replicas as tenant count grows. No such infrastructure
 * exists anywhere in this codebase - building one is outside this
 * phase's "do not create duplicate infrastructure" instruction.
 * Aggregation queries run directly against the primary database for
 * this MVP, same honest-gap pattern as the async job-queue note in
 * schema/communication.ts.
 */

export const savedReportDefinition = pgTable(
  "saved_report_definition",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    reportType: text("report_type").notNull(),
    name: text("name").notNull(),
    filters: jsonb("filters").notNull().$type<Record<string, unknown>>(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("saved_report_definition_school_id_idx").on(table.schoolId),
    index("saved_report_definition_user_id_idx").on(table.userId),
  ],
).enableRLS();

export const dashboardConfiguration = pgTable(
  "dashboard_configuration",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    widgetConfig: jsonb("widget_config").notNull().$type<Record<string, unknown>>(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("dashboard_configuration_school_id_idx").on(table.schoolId),
    index("dashboard_configuration_user_id_idx").on(table.userId),
  ],
).enableRLS();
