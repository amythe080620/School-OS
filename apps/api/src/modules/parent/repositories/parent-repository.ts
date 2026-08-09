import { eq, and, ilike, or, desc, asc, sql as sqlOp, exists, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListParentsQuery } from "@school-os/shared-validation";

/** Parent Repository (Task 2.9) - data access only, mirrors teacher-repository.ts's structure. */

export interface ParentRow {
  id: string;
  schoolId: string;
  userId: string | null;
  fullName: string;
  mobileNumber: string | null;
  alternateMobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  occupation: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findParentById(id: string): Promise<ParentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.parent).where(eq(schema.parent.id, id)).limit(1);
  return row ?? null;
}

export interface ListParentsResult {
  rows: ParentRow[];
  total: number;
}

/**
 * Branch-scoped filtering is an EXISTS subquery through
 * student_guardian_relationship -> student.branch_id, since Parent
 * itself carries no branchId - same subquery-filtering pattern already
 * established for Subject's Branch-availability filtering (Task 2.6).
 */
export async function listParents(
  query: ListParentsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListParentsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.parent.isDeleted, false));
  if (query.status) conditions.push(eq(schema.parent.status, query.status));
  if (restrictToSchoolId) conditions.push(eq(schema.parent.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) {
    conditions.push(
      exists(
        db
          .select({ one: sqlOp`1` })
          .from(schema.studentGuardianRelationship)
          .innerJoin(
            schema.student,
            eq(schema.student.id, schema.studentGuardianRelationship.studentId),
          )
          .where(
            and(
              eq(schema.studentGuardianRelationship.parentId, schema.parent.id),
              eq(schema.student.branchId, effectiveBranchId),
            ),
          ),
      ),
    );
  }

  // "Student Relationship View" (Task 2.9) - list Parents linked to a
  // specific Student, staying within this module's own list endpoint
  // rather than adding a new route to the locked Student module.
  if (query.studentId) {
    conditions.push(
      exists(
        db
          .select({ one: sqlOp`1` })
          .from(schema.studentGuardianRelationship)
          .where(
            and(
              eq(schema.studentGuardianRelationship.parentId, schema.parent.id),
              eq(schema.studentGuardianRelationship.studentId, query.studentId),
            ),
          ),
      ),
    );
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.parent.fullName, pattern),
      ilike(schema.parent.email, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn = query.sortBy === "fullName" ? schema.parent.fullName : schema.parent.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.parent)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.parent)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateParentInput {
  schoolId: string;
  fullName: string;
  mobileNumber?: string | undefined;
  alternateMobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  occupation?: string | undefined;
  createdBy: string;
}

export async function insertParent(input: CreateParentInput): Promise<ParentRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.parent)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create parent - no row returned.");
  return row;
}

export interface UpdateParentInput {
  fullName?: string | undefined;
  mobileNumber?: string | undefined;
  alternateMobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  occupation?: string | undefined;
}

export async function updateParentRow(
  id: string,
  patch: UpdateParentInput,
  updatedBy: string,
): Promise<ParentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.parent)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.parent.id, id))
    .returning();
  return row ?? null;
}

export async function setParentArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<ParentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.parent)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.parent.id, id))
    .returning();
  return row ?? null;
}

export async function setParentStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<ParentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.parent)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.parent.id, id))
    .returning();
  return row ?? null;
}

export async function setParentPhoto(id: string, photoFileId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.parent)
    .set({ photoFileId, updatedAt: new Date() })
    .where(eq(schema.parent.id, id));
}

// --- Student-Guardian Relationship ---

export interface StudentGuardianRelationshipRow {
  id: string;
  parentId: string;
  studentId: string;
  relationship: string | null;
  isEmergencyContact: boolean;
  createdAt: Date;
}

export async function listRelationshipsForParent(
  parentId: string,
): Promise<StudentGuardianRelationshipRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.studentGuardianRelationship)
    .where(eq(schema.studentGuardianRelationship.parentId, parentId));
}

export async function listRelationshipsForStudent(
  studentId: string,
): Promise<StudentGuardianRelationshipRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.studentGuardianRelationship)
    .where(eq(schema.studentGuardianRelationship.studentId, studentId));
}

export async function findRelationship(
  parentId: string,
  studentId: string,
): Promise<StudentGuardianRelationshipRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.studentGuardianRelationship)
    .where(
      and(
        eq(schema.studentGuardianRelationship.parentId, parentId),
        eq(schema.studentGuardianRelationship.studentId, studentId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function insertRelationship(input: {
  parentId: string;
  studentId: string;
  relationship?: string | undefined;
  isEmergencyContact: boolean;
  createdBy: string;
}): Promise<StudentGuardianRelationshipRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.studentGuardianRelationship).values(input).returning();
  if (!row) throw new Error("Failed to create relationship - no row returned.");
  return row;
}
