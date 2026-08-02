import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { userAccount } from "./identity";
import { school } from "./platform";

/**
 * NOT an entity named in 03_DATABASE_ARCHITECTURE.md Section 3 - added per
 * Task 1.6's explicit request and 09_SECURITY_GUIDE.md Section 7's
 * requirement that "a Super Admin or School Administrator can
 * force-terminate a specific User's active sessions." Supabase Auth
 * (DEC-005) manages actual token/session state internally; this table
 * stores only session METADATA for that capability - never the tokens
 * themselves (09_SECURITY_GUIDE.md Section 8: tokens are not
 * platform-database-persisted). supabaseSessionId is an opaque reference
 * only, used to correlate a force-logout action with Supabase's own
 * session invalidation API, not to reconstruct or validate a session
 * locally.
 */
export const userSession = pgTable(
  "user_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    schoolId: uuid("school_id").references(() => school.id, { onDelete: "cascade" }),
    supabaseSessionId: text("supabase_session_id").notNull(),
    deviceInfo: text("device_info"),
    ipAddress: text("ip_address"),

    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("user_session_user_id_idx").on(table.userId),
    index("user_session_school_id_idx").on(table.schoolId),
  ],
).enableRLS();
