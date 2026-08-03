import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListAcademicSessionsQuery } from "@school-os/shared-validation";

/** Academic Session Repository (Task 2.3) - data access only, mirrors branch-repository.ts's structure. */

export interface AcademicSessionRow {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  status: "inactive" | "active" | "closed";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findAcademicSessionById(id: string): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.academicSession)
    .where(eq(schema.academicSession.id, id))
    .limit(1);
  return row ?? null;
}

export async function findAcademicSessionByCode(
  schoolId: string,
  code: string,
): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.academicSession)
    .where(
      and(eq(schema.academicSession.schoolId, schoolId), eq(schema.academicSession.code, code)),
    )
    .limit(1);
  return row ?? null;
}

export async function findActiveSessionForSchool(
  schoolId: string,
): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.academicSession)
    .where(
      and(
        eq(schema.academicSession.schoolId, schoolId),
        eq(schema.academicSession.status, "active"),
        eq(schema.academicSession.isDeleted, false),
      ),
    )
    .limit(1);
  return row ?? null;
}

export interface ListAcademicSessionsResult {
  rows: AcademicSessionRow[];
  total: number;
}

export async function listAcademicSessions(
  query: ListAcademicSessionsQuery,
  restrictToSchoolId?: string,
): Promise<ListAcademicSessionsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.academicSession.isDeleted, false));
  if (query.status) conditions.push(eq(schema.academicSession.status, query.status));
  const effectiveSchoolId = restrictToSchoolId ?? query.schoolId;
  if (effectiveSchoolId) conditions.push(eq(schema.academicSession.schoolId, effectiveSchoolId));
  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.academicSession.name, pattern),
      ilike(schema.academicSession.code, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "name"
      ? schema.academicSession.name
      : query.sortBy === "startDate"
        ? schema.academicSession.startDate
        : schema.academicSession.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.academicSession)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.academicSession)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateAcademicSessionInput {
  schoolId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  createdBy: string;
}

export async function insertAcademicSession(
  input: CreateAcademicSessionInput,
): Promise<AcademicSessionRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.academicSession)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create academic session - no row returned.");
  return row;
}

export interface UpdateAcademicSessionInput {
  name?: string | undefined;
  code?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

export async function updateAcademicSessionRow(
  id: string,
  patch: UpdateAcademicSessionInput,
  updatedBy: string,
): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.academicSession)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.academicSession.id, id))
    .returning();
  return row ?? null;
}

export async function setAcademicSessionArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.academicSession)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.academicSession.id, id))
    .returning();
  return row ?? null;
}

/**
 * Atomically deactivates the current active session (if any) and
 * activates the target session, within a single transaction - the
 * application-layer half of "only one ACTIVE session per School"
 * (the database partial unique index, migrate.ts, is the actual
 * guarantee; this transaction keeps the two-step change atomic so no
 * intermediate state - zero active, or the old row failing to update
 * after the new one succeeds - is ever visible to another request).
 */
export async function activateSessionTransactionally(
  schoolId: string,
  sessionId: string,
  updatedBy: string,
): Promise<AcademicSessionRow> {
  const db = getDatabaseClient();

  return db.transaction(async (tx) => {
    await tx
      .update(schema.academicSession)
      .set({ status: "inactive", updatedBy, updatedAt: new Date() })
      .where(
        and(
          eq(schema.academicSession.schoolId, schoolId),
          eq(schema.academicSession.status, "active"),
        ),
      );

    const [activated] = await tx
      .update(schema.academicSession)
      .set({ status: "active", updatedBy, updatedAt: new Date() })
      .where(eq(schema.academicSession.id, sessionId))
      .returning();

    if (!activated) {
      throw new Error("Failed to activate academic session - no row returned.");
    }
    return activated;
  });
}

export async function setAcademicSessionStatusRow(
  id: string,
  status: "inactive" | "closed",
  updatedBy: string,
): Promise<AcademicSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.academicSession)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.academicSession.id, id))
    .returning();
  return row ?? null;
}
