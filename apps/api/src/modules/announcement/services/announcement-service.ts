import { eq, and } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import {
  findAnnouncementById,
  listAnnouncements as repoListAnnouncements,
  listAnnouncementsForRole,
  insertAnnouncement,
  updateAnnouncementRow,
  setAnnouncementArchived,
  type AnnouncementRow,
} from "../repositories/announcement-repository";
import { raiseNotificationEvent } from "../../notification/services/notification-service";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
  ListAnnouncementsQuery,
} from "@school-os/shared-validation";

/**
 * Announcement Service (Phase 4). "School/Branch --1--*--> Announcement
 * --*--*--> Recipient Audience (Role/Section scope)"
 * (03_DATABASE_ARCHITECTURE.md Section 3.8) - creating an Announcement
 * also raises a Notification Event (via notification-service.ts, the
 * same reusable engine every other module uses), fanning out to every
 * user_account whose resolved role is in the Announcement's
 * audienceRoles, scoped to the same School (and Branch, when the
 * Announcement is Branch-scoped) - "Do NOT create a separate
 * notification system," this reuses the one Notification Service.
 */

export class BranchNotFoundError extends Error {
  constructor() {
    super("The selected Branch does not exist, or belongs to a different School.");
    this.name = "BranchNotFoundError";
  }
}
export class AnnouncementCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this Announcement.");
    this.name = "AnnouncementCrossTenantAccessError";
  }
}

async function getAccessibleAnnouncementOrThrow(
  announcementId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  const row = await findAnnouncementById(announcementId);
  if (!row || row.isDeleted) throw new AnnouncementCrossTenantAccessError();
  if (callerIsSuperAdmin) return row;
  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new AnnouncementCrossTenantAccessError();
  }
  if (row.schoolId === callerSchoolId) return row;
  throw new AnnouncementCrossTenantAccessError();
}

/** Resolves the CALLER's own role names, for the recipient-facing feed (listMyAnnouncementFeed) - a small, local addition since TenantContext (auth/resolvers/tenant-resolver.ts) doesn't carry role names, and changing that shared type would ripple through every existing guard across every module. */
export async function getCallerRoleNames(userId: string): Promise<string[]> {
  const db = getDatabaseClient();
  const rows = await db
    .select({ roleName: schema.role.name })
    .from(schema.userRole)
    .innerJoin(schema.role, eq(schema.role.id, schema.userRole.roleId))
    .where(eq(schema.userRole.userId, userId));
  return rows.map((r) => r.roleName);
}

/** Resolves every user_account whose role is in audienceRoles, scoped to the School (and Branch, if set). Reuses the existing RBAC user_role table. */
async function resolveAudienceUserIds(
  schoolId: string,
  branchId: string | undefined,
  audienceRoles: string[],
): Promise<string[]> {
  const db = getDatabaseClient();
  const roleRows = await db
    .select({ userId: schema.userAccount.id, roleName: schema.role.name })
    .from(schema.userAccount)
    .innerJoin(schema.userRole, eq(schema.userRole.userId, schema.userAccount.id))
    .innerJoin(schema.role, eq(schema.role.id, schema.userRole.roleId))
    .where(
      and(
        eq(schema.userAccount.schoolId, schoolId),
        branchId ? eq(schema.userAccount.branchId, branchId) : undefined,
        eq(schema.userAccount.isDeleted, false),
      ),
    );
  const matched = roleRows.filter((r) => audienceRoles.includes(r.roleName)).map((r) => r.userId);
  return Array.from(new Set(matched));
}

export async function createAnnouncement(
  input: CreateAnnouncementRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  if (!callerSchoolId && !callerIsSuperAdmin) {
    throw new AnnouncementCrossTenantAccessError();
  }
  const schoolId = callerSchoolId;
  if (!schoolId) throw new AnnouncementCrossTenantAccessError();

  const branchId = callerBranchId ?? input.branchId;
  if (input.branchId && callerBranchId && input.branchId !== callerBranchId) {
    throw new BranchNotFoundError();
  }

  const newAnnouncement = await insertAnnouncement({
    schoolId,
    branchId,
    sectionId: input.sectionId,
    title: input.title,
    body: input.body,
    audienceRoles: input.audienceRoles,
    createdBy: actorUserId,
  });

  const recipientUserIds = await resolveAudienceUserIds(schoolId, branchId, input.audienceRoles);

  await raiseNotificationEvent({
    schoolId,
    branchId,
    sourceModule: "announcement",
    sourceType: "announcement",
    sourceId: newAnnouncement.id,
    eventType: "announcement.posted",
    payload: { title: newAnnouncement.title },
    recipientUserIds,
    actorUserId,
  });

  await recordAuthAuditEntry({
    action: "announcement_created",
    actorUserId,
    schoolId,
    metadata: {
      announcementId: newAnnouncement.id,
      title: newAnnouncement.title,
      recipientCount: recipientUserIds.length,
    },
  });

  return newAnnouncement;
}

export async function getAnnouncement(
  announcementId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  return getAccessibleAnnouncementOrThrow(
    announcementId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
}

export async function listAnnouncementsForCaller(
  query: ListAnnouncementsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return repoListAnnouncements(query);
  if (callerBranchId) return repoListAnnouncements(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListAnnouncements(query, callerSchoolId);
}

/** Recipient-facing feed for the CALLER's own role, e.g. a Teacher viewing Announcements addressed to Teachers. */
export async function listMyAnnouncementFeed(
  callerSchoolId: string | null,
  callerRoleName: string,
  page: number,
  pageSize: number,
) {
  if (!callerSchoolId) return { rows: [], total: 0 };
  return listAnnouncementsForRole(callerSchoolId, callerRoleName, page, pageSize);
}

export async function updateAnnouncement(
  announcementId: string,
  patch: UpdateAnnouncementRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  await getAccessibleAnnouncementOrThrow(
    announcementId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const updated = await updateAnnouncementRow(announcementId, patch, actorUserId);
  if (!updated) throw new AnnouncementCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "announcement_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { announcementId, fields: Object.keys(patch) },
  });
  return updated;
}

export async function archiveAnnouncement(
  announcementId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  const row = await getAccessibleAnnouncementOrThrow(
    announcementId,
    callerSchoolId,
    callerBranchId,
    callerIsSuperAdmin,
  );
  const archived = await setAnnouncementArchived(announcementId, true, actorUserId);
  if (!archived) throw new AnnouncementCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "announcement_archived",
    actorUserId,
    schoolId: row.schoolId,
    metadata: { announcementId },
  });
  return archived;
}

export async function restoreAnnouncement(
  announcementId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AnnouncementRow> {
  const existing = await findAnnouncementById(announcementId);
  if (!existing) throw new AnnouncementCrossTenantAccessError();
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (existing.branchId !== callerBranchId) throw new AnnouncementCrossTenantAccessError();
    } else if (existing.schoolId !== callerSchoolId) {
      throw new AnnouncementCrossTenantAccessError();
    }
  }
  const restored = await setAnnouncementArchived(announcementId, false, actorUserId);
  if (!restored) throw new AnnouncementCrossTenantAccessError();
  await recordAuthAuditEntry({
    action: "announcement_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { announcementId },
  });
  return restored;
}
