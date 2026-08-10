import { eq, and, desc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListAnnouncementsQuery } from "@school-os/shared-validation";

/** Announcement Repository (Phase 4) - mirrors attendance-repository.ts's structure. */

export interface AnnouncementRow {
  id: string;
  schoolId: string;
  branchId: string | null;
  sectionId: string | null;
  title: string;
  body: string;
  audienceRoles: string[];
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findAnnouncementById(id: string): Promise<AnnouncementRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.announcement)
    .where(eq(schema.announcement.id, id))
    .limit(1);
  return row ?? null;
}

export interface ListAnnouncementsResult {
  rows: AnnouncementRow[];
  total: number;
}

export async function listAnnouncements(
  query: ListAnnouncementsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListAnnouncementsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.announcement.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.announcement.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.announcement.branchId, effectiveBranchId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.announcement)
      .where(whereClause)
      .orderBy(desc(schema.announcement.createdAt))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.announcement)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

/** Recipient-facing feed: Announcements whose audienceRoles include the caller's role. */
export async function listAnnouncementsForRole(
  schoolId: string,
  roleName: string,
  page: number,
  pageSize: number,
): Promise<ListAnnouncementsResult> {
  const db = getDatabaseClient();
  const whereClause = and(
    eq(schema.announcement.schoolId, schoolId),
    eq(schema.announcement.isDeleted, false),
    sqlOp`${schema.announcement.audienceRoles} @> ${JSON.stringify([roleName])}::jsonb`,
  );

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.announcement)
      .where(whereClause)
      .orderBy(desc(schema.announcement.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.announcement)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertAnnouncement(input: {
  schoolId: string;
  branchId?: string | undefined;
  sectionId?: string | undefined;
  title: string;
  body: string;
  audienceRoles: string[];
  createdBy: string;
}): Promise<AnnouncementRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.announcement)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create announcement - no row returned.");
  return row;
}

export async function updateAnnouncementRow(
  id: string,
  patch: {
    title?: string | undefined;
    body?: string | undefined;
    audienceRoles?: string[] | undefined;
  },
  updatedBy: string,
): Promise<AnnouncementRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.announcement)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.announcement.id, id))
    .returning();
  return row ?? null;
}

export async function setAnnouncementArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<AnnouncementRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.announcement)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.announcement.id, id))
    .returning();
  return row ?? null;
}
