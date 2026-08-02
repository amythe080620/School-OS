import { pgTable, uuid, text, boolean, timestamp, unique, index } from "drizzle-orm/pg-core";
import { school } from "./platform";

/**
 * NOT an entity named in 03_DATABASE_ARCHITECTURE.md Section 3 - added per
 * Task 1.6's explicit request. Modeled on the "Shared reference data"
 * ownership category the locked architecture already defines (Section 4's
 * Data Ownership Model table: "Platform-defined defaults that Schools may
 * consume as-is or override... once overridden by a School, the override
 * is School-owned"), using the exact same nullable-schoolId pattern
 * already established for notification_template.ts below - not a new
 * ownership concept, an application of the existing one.
 *
 * schoolId null = the platform-wide default for that key.
 * schoolId set = that specific School's override, taking precedence.
 */
export const featureFlag = pgTable(
  "feature_flag",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    description: text("description"),
    isEnabled: boolean("is_enabled").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    unique("feature_flag_key_school_unique").on(table.key, table.schoolId),
    index("feature_flag_school_id_idx").on(table.schoolId),
  ],
).enableRLS();
