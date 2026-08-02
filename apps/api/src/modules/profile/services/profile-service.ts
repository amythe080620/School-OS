import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import { recordAuthAuditEntry } from "../../auth/audit";

/**
 * Profile Service (Task 1.9).
 *
 * "User can edit only own profile" (Task 1.9's explicit security
 * requirement) is enforced structurally here: every function takes the
 * caller's own userId (resolved server-side by requireAuth, Task 1.7 -
 * never a client-supplied "which user to edit" parameter), so there is no
 * code path through this service that can target another user's profile.
 * This is the single-user analogue of the RBAC Service's (Task 1.8)
 * cross-tenant protection - here the boundary is per-user, not per-School.
 */

export interface ProfileData {
  userId: string;
  email: string;
  fullName: string;
  avatarFileId: string | null;
  lastLoginAt: string | null;
  schoolId: string | null;
  branchId: string | null;
}

export async function getOwnProfile(userId: string): Promise<ProfileData | null> {
  const db = getDatabaseClient();
  const [account] = await db
    .select({
      userId: schema.userAccount.id,
      email: schema.userAccount.email,
      fullName: schema.userAccount.fullName,
      avatarFileId: schema.userAccount.avatarFileId,
      lastLoginAt: schema.userAccount.lastLoginAt,
      schoolId: schema.userAccount.schoolId,
      branchId: schema.userAccount.branchId,
    })
    .from(schema.userAccount)
    .where(eq(schema.userAccount.id, userId))
    .limit(1);

  if (!account) return null;

  return {
    ...account,
    lastLoginAt: account.lastLoginAt ? account.lastLoginAt.toISOString() : null,
  };
}

export interface UpdateProfileInput {
  fullName?: string | undefined;
}

export async function updateOwnProfile(userId: string, input: UpdateProfileInput): Promise<void> {
  const db = getDatabaseClient();

  const updates: Partial<typeof schema.userAccount.$inferInsert> = { updatedAt: new Date() };
  if (input.fullName !== undefined) {
    updates.fullName = input.fullName;
  }

  await db.update(schema.userAccount).set(updates).where(eq(schema.userAccount.id, userId));

  await recordAuthAuditEntry({
    action: "profile_updated",
    actorUserId: userId,
    metadata: { fields: Object.keys(input) },
  });
}

/** Sets the avatar reference on the caller's own profile - called after avatar-service.ts's upload succeeds. */
export async function setOwnAvatar(userId: string, fileReferenceId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.userAccount)
    .set({ avatarFileId: fileReferenceId, updatedAt: new Date() })
    .where(eq(schema.userAccount.id, userId));

  await recordAuthAuditEntry({
    action: "avatar_updated",
    actorUserId: userId,
  });
}
