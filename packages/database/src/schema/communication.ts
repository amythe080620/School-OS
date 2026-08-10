import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school, branch } from "./platform";
import { section } from "./section";

/**
 * Communication (Phase 4). Locked entities
 * (03_DATABASE_ARCHITECTURE.md Section 3.8, "Cluster G"): Notification
 * Template, Notification Event, Notification Delivery Record,
 * Announcement.
 *
 * Notification Template already exists (schema/notification-template.ts,
 * built in Task 1.6 anticipating this exact phase) - reused here as-is,
 * not duplicated. Only the three remaining operational entities
 * (Event, Delivery Record, Announcement) are defined below.
 *
 * "Business Module --*--1--> Notification Event --1--*--> Notification
 * Delivery Record (per recipient/channel)" - any Phase 1-3 module can
 * raise an Event; each Event fans out into one Delivery Record per
 * recipient.
 *
 * IMPORTANT: 02_SYSTEM_ARCHITECTURE.md Section 11 describes dispatch via
 * "Background Job Workers" - no such queue infrastructure exists
 * anywhere in this codebase (Phases 1-3 never established one), and
 * inventing one is outside this phase's own "do not create duplicate
 * infrastructure" instruction. The Notification Service therefore
 * performs the event->delivery fan-out SYNCHRONOUSLY, in-process - this
 * satisfies the locked conceptual flow and the idempotency guarantee,
 * without fabricating async infrastructure this phase doesn't ask for.
 */

export const announcement = pgTable(
  "announcement",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").references(() => branch.id, { onDelete: "set null" }),
    sectionId: uuid("section_id").references(() => section.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    audienceRoles: jsonb("audience_roles").notNull().$type<string[]>(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("announcement_school_id_idx").on(table.schoolId),
    index("announcement_branch_id_idx").on(table.branchId),
  ],
).enableRLS();

export const notificationEvent = pgTable(
  "notification_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").references(() => branch.id, { onDelete: "set null" }),
    sourceModule: text("source_module").notNull(),
    sourceType: text("source_type").notNull(),
    sourceId: uuid("source_id"),
    eventType: text("event_type").notNull(),
    templateKey: text("template_key"), // matches notification_template.key (see notification-template.ts)
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("notification_event_school_id_idx").on(table.schoolId),
    unique("notification_event_source_unique").on(
      table.sourceType,
      table.sourceId,
      table.eventType,
    ),
  ],
).enableRLS();

export const notificationChannelEnum = pgEnum("notification_channel", ["in_app", "email", "sms"]);
export const notificationDeliveryStatusEnum = pgEnum("notification_delivery_status", [
  "pending",
  "sent",
  "failed",
  "read",
]);

export const notificationDeliveryRecord = pgTable(
  "notification_delivery_record",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    notificationEventId: uuid("notification_event_id")
      .notNull()
      .references(() => notificationEvent.id, { onDelete: "cascade" }),
    recipientUserId: uuid("recipient_user_id").notNull(),
    channel: notificationChannelEnum("channel").notNull().default("in_app"),
    status: notificationDeliveryStatusEnum("status").notNull().default("pending"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notification_delivery_record_event_id_idx").on(table.notificationEventId),
    index("notification_delivery_record_recipient_idx").on(table.recipientUserId),
    unique("notification_delivery_record_event_recipient_channel_unique").on(
      table.notificationEventId,
      table.recipientUserId,
      table.channel,
    ),
  ],
).enableRLS();
