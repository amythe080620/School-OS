import { pgTable, uuid, text, timestamp, jsonb, bigint, boolean, index } from "drizzle-orm/pg-core";
import { school } from "./platform";
import { userAccount } from "./identity";

/**
 * Cluster J — Platform Integrity (03_DATABASE_ARCHITECTURE.md Section 3.11)
 *
 * schoolId is nullable specifically for Platform-level entries (Super
 * Admin actions), kept structurally distinct from School-owned entries by
 * that nullability rather than a separate table, per Section 3.11's
 * ownership note.
 */
export const auditLogEntry = pgTable(
  "audit_log_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "set null" }),
    actorUserId: uuid("actor_user_id").references(() => userAccount.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_log_entry_school_id_idx").on(table.schoolId),
    index("audit_log_entry_actor_user_id_idx").on(table.actorUserId),
    // Composite: "audit history for this specific entity" is the single
    // most common audit-log read pattern (06_DEVELOPMENT_RULES.md
    // Section 24's audit-trail purpose).
    index("audit_log_entry_entity_idx").on(table.entityType, table.entityId),
  ],
).enableRLS();

/**
 * Database-side pointer only - never stores raw file bytes
 * (02_SYSTEM_ARCHITECTURE.md Section 10; packages/database/src/storage.ts
 * wraps the actual Supabase Storage object referenced by storagePath).
 */
export const fileReference = pgTable(
  "file_reference",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    uploadedBy: uuid("uploaded_by").references(() => userAccount.id, { onDelete: "set null" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("file_reference_school_id_idx").on(table.schoolId),
    index("file_reference_uploaded_by_idx").on(table.uploadedBy),
  ],
).enableRLS();
