import { pgTable, uuid, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * INFRASTRUCTURE TABLE — NOT a business entity.
 *
 * Task 1.5 explicitly excludes creating business tables, users, roles, or
 * permissions (03_DATABASE_ARCHITECTURE.md Section 3's clusters are all
 * future-task scope). This table exists solely so the connection layer,
 * migration framework, and Row Level Security mechanics can be genuinely
 * tested end-to-end now, rather than only asserted to work in the abstract.
 *
 * It follows every standard fixed in 03_DATABASE_ARCHITECTURE.md Section 2
 * anyway (UUID PK, audit timestamps, snake_case) so that when the first real
 * business table is added in Phase 1's later tasks, the pattern this table
 * demonstrates is exactly the one to copy - not a shortcut to unlearn.
 *
 * RLS policy: intentionally permissive-but-present (any authenticated role
 * may read, no one may write except via the service-role/admin client) -
 * the point is proving the mechanism is wired correctly, not modeling real
 * tenant isolation, which requires the actual School/Branch tables from
 * 03_DATABASE_ARCHITECTURE.md Section 3.2 (a later task).
 */
export const internalHealthCheck = pgTable("_internal_health_check", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  isDeleted: boolean("is_deleted").notNull().default(false),
}).enableRLS();

// Row Level Security policy definitions live in the generated migration
// (database/migrations/) as raw SQL, since Drizzle's pgTable RLS builder
// covers enabling RLS but policy authoring is clearer as explicit SQL,
// consistent with 03_DATABASE_ARCHITECTURE.md Section 5.2's requirement
// that RLS be reviewable, not implicit. See migrate.ts for the applied
// policy text.
export const internalHealthCheckPolicyName = "internal_health_check_read_only" as const;
