import { eq, desc } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Activity Service (Task 1.10's Activity Timeline).
 *
 * Real data, not a fabricated business widget: audit_log_entry
 * (03_DATABASE_ARCHITECTURE.md Section 3.11) already exists and is
 * genuinely populated by every auth/profile/RBAC action taken so far
 * (Tasks 1.7-1.9's recordAuthAuditEntry calls). This is a read-only view
 * over already-real data, not a new business entity.
 *
 * Scoped to the caller's own actorUserId - "activity" here means "things
 * I did," not a School-wide audit feed (which would require School-level
 * permission gating this task doesn't need to design, since a personal
 * timeline needs none - it's inherently own-user-only, the same
 * structural boundary already established for Profile/Preferences
 * services in Task 1.9).
 */

export interface ActivityItem {
  id: string;
  action: string;
  createdAt: string;
}

export async function getOwnRecentActivity(userId: string, limit = 10): Promise<ActivityItem[]> {
  const db = getDatabaseClient();

  const rows = await db
    .select({
      id: schema.auditLogEntry.id,
      action: schema.auditLogEntry.action,
      createdAt: schema.auditLogEntry.createdAt,
    })
    .from(schema.auditLogEntry)
    .where(eq(schema.auditLogEntry.actorUserId, userId))
    .orderBy(desc(schema.auditLogEntry.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    createdAt: row.createdAt.toISOString(),
  }));
}
