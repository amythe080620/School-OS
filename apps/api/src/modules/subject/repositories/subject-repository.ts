import { eq, and, ilike, or, desc, asc, sql as sqlOp, exists, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListSubjectsQuery } from "@school-os/shared-validation";

/** Subject Repository (Task 2.6) - data access only, mirrors class-repository.ts's structure, extended with availability-junction handling. */

export interface SubjectRow {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  type: "core" | "elective";
  displayOrder: number;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findSubjectById(id: string): Promise<SubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.subject).where(eq(schema.subject.id, id)).limit(1);
  return row ?? null;
}

export async function findSubjectByCode(
  schoolId: string,
  code: string,
): Promise<SubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.subject)
    .where(and(eq(schema.subject.schoolId, schoolId), eq(schema.subject.code, code)))
    .limit(1);
  return row ?? null;
}

export interface ListSubjectsResult {
  rows: SubjectRow[];
  total: number;
}

export async function listSubjects(
  query: ListSubjectsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListSubjectsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.subject.isDeleted, false));
  if (query.status) conditions.push(eq(schema.subject.status, query.status));
  if (query.type) conditions.push(eq(schema.subject.type, query.type));
  if (restrictToSchoolId) conditions.push(eq(schema.subject.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) {
    conditions.push(
      exists(
        db
          .select({ one: sqlOp`1` })
          .from(schema.subjectAvailability)
          .where(
            and(
              eq(schema.subjectAvailability.subjectId, schema.subject.id),
              eq(schema.subjectAvailability.branchId, effectiveBranchId),
            ),
          ),
      ),
    );
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.subject.name, pattern),
      ilike(schema.subject.code, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "name"
      ? schema.subject.name
      : query.sortBy === "displayOrder"
        ? schema.subject.displayOrder
        : schema.subject.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.subject)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.subject)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateSubjectInput {
  schoolId: string;
  name: string;
  code: string;
  type: "core" | "elective";
  displayOrder: number;
  createdBy: string;
}

export async function insertSubject(input: CreateSubjectInput): Promise<SubjectRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.subject)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create subject - no row returned.");
  return row;
}

export interface UpdateSubjectInput {
  name?: string | undefined;
  code?: string | undefined;
  type?: "core" | "elective" | undefined;
  displayOrder?: number | undefined;
}

export async function updateSubjectRow(
  id: string,
  patch: UpdateSubjectInput,
  updatedBy: string,
): Promise<SubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.subject)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.subject.id, id))
    .returning();
  return row ?? null;
}

export async function setSubjectArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<SubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.subject)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.subject.id, id))
    .returning();
  return row ?? null;
}

export async function setSubjectStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<SubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.subject)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.subject.id, id))
    .returning();
  return row ?? null;
}

// --- Availability junction ---

export interface SubjectAvailabilityRow {
  id: string;
  subjectId: string;
  branchId: string;
  academicSessionId: string;
  createdAt: Date;
}

export async function listSubjectAvailability(
  subjectId: string,
): Promise<SubjectAvailabilityRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.subjectAvailability)
    .where(eq(schema.subjectAvailability.subjectId, subjectId));
}

export async function findSubjectAvailability(
  subjectId: string,
  branchId: string,
  academicSessionId: string,
): Promise<SubjectAvailabilityRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.subjectAvailability)
    .where(
      and(
        eq(schema.subjectAvailability.subjectId, subjectId),
        eq(schema.subjectAvailability.branchId, branchId),
        eq(schema.subjectAvailability.academicSessionId, academicSessionId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function insertSubjectAvailability(input: {
  subjectId: string;
  branchId: string;
  academicSessionId: string;
  createdBy: string;
}): Promise<SubjectAvailabilityRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.subjectAvailability)
    .values(input)
    .onConflictDoNothing({
      target: [
        schema.subjectAvailability.subjectId,
        schema.subjectAvailability.branchId,
        schema.subjectAvailability.academicSessionId,
      ],
    })
    .returning();
  if (row) return row;
  return findSubjectAvailability(input.subjectId, input.branchId, input.academicSessionId);
}

export async function deleteSubjectAvailability(
  subjectId: string,
  branchId: string,
  academicSessionId: string,
): Promise<void> {
  const db = getDatabaseClient();
  await db
    .delete(schema.subjectAvailability)
    .where(
      and(
        eq(schema.subjectAvailability.subjectId, subjectId),
        eq(schema.subjectAvailability.branchId, branchId),
        eq(schema.subjectAvailability.academicSessionId, academicSessionId),
      ),
    );
}
