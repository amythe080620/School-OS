import { pgTable, uuid, text, timestamp, unique, index } from "drizzle-orm/pg-core";
import { school } from "./platform";

/**
 * Cluster G — Communication (03_DATABASE_ARCHITECTURE.md Section 3.8),
 * TEMPLATE DEFINITIONS ONLY.
 *
 * Section 3.8's full entity list is "Notification Template, Notification
 * Event, Notification Delivery Record, Announcement" - the operational
 * entities (Event, Delivery Record, Announcement) belong to the
 * Communication Module, which is Phase 4 scope
 * (07_PHASE_DEVELOPMENT_PLAN.md Section 27.4), not built here. This table
 * exists because Task 1.6 explicitly requested it and it is independently
 * a named, locked entity - it stores reusable message content, never
 * triggers delivery (03_DATABASE_ARCHITECTURE.md Section 3.8: "Notification
 * Templates may be Platform-owned shared defaults, with School-level
 * overrides permitted"), using the identical nullable-schoolId
 * default/override pattern as feature_flag.ts.
 */
export const notificationTemplate = pgTable(
  "notification_template",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    channel: text("channel").notNull(), // 'email' | 'whatsapp' - not a DB enum yet, no channel logic exists until Phase 4
    subject: text("subject"),
    body: text("body").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    unique("notification_template_key_school_channel_unique").on(
      table.key,
      table.schoolId,
      table.channel,
    ),
    index("notification_template_school_id_idx").on(table.schoolId),
  ],
).enableRLS();
