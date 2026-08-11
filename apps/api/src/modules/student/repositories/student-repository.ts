import { eq, and, ilike, or, desc, asc, inArray, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListStudentsQuery } from "@school-os/shared-validation";

/** Student Repository (Task 2.8) - data access only, mirrors teacher-repository.ts's structure. */

export interface StudentRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  sectionId: string;
  admissionNumber: string;
  rollNumber: string | null;
  firstName: string;
  lastName: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  bloodGroup: string | null;
  nationalId: string | null;
  mobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianMobile: string | null;
  guardianEmail: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findStudentById(id: string): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.student).where(eq(schema.student.id, id)).limit(1);
  return row ?? null;
}

/** Phase 7 performance hardening: bulk fetch for validating a whole roster (e.g. every Student in a mark-attendance/record-exam-results batch) in one query instead of one query per entry. */
export async function findStudentsByIds(ids: string[]): Promise<StudentRow[]> {
  if (ids.length === 0) return [];
  const db = getDatabaseClient();
  return db.select().from(schema.student).where(inArray(schema.student.id, ids));
}

export async function findStudentByAdmissionNumber(
  schoolId: string,
  admissionNumber: string,
): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.student)
    .where(
      and(
        eq(schema.student.schoolId, schoolId),
        eq(schema.student.admissionNumber, admissionNumber),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function findStudentByRollNumber(
  classId: string,
  academicSessionId: string,
  rollNumber: string,
): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.student)
    .where(
      and(
        eq(schema.student.classId, classId),
        eq(schema.student.academicSessionId, academicSessionId),
        eq(schema.student.rollNumber, rollNumber),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Highest existing count for a School's admission numbers (Task 2.8's "Admission Number Generation") - counts archived rows too, so a restored/soft-deleted record can never cause a reused number. */
export async function countAllStudentsForSchool(schoolId: string): Promise<number> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({ count: sqlOp<number>`count(*)::int` })
    .from(schema.student)
    .where(eq(schema.student.schoolId, schoolId));
  return row?.count ?? 0;
}

export interface ListStudentsResult {
  rows: StudentRow[];
  total: number;
}

export async function listStudents(
  query: ListStudentsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListStudentsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.student.isDeleted, false));
  if (query.status) conditions.push(eq(schema.student.status, query.status));
  if (query.classId) conditions.push(eq(schema.student.classId, query.classId));
  if (query.sectionId) conditions.push(eq(schema.student.sectionId, query.sectionId));
  if (query.academicSessionId)
    conditions.push(eq(schema.student.academicSessionId, query.academicSessionId));

  if (restrictToBranchId) {
    conditions.push(eq(schema.student.branchId, restrictToBranchId));
  } else if (query.branchId) {
    conditions.push(eq(schema.student.branchId, query.branchId));
  }
  if (restrictToSchoolId) conditions.push(eq(schema.student.schoolId, restrictToSchoolId));

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.student.firstName, pattern),
      ilike(schema.student.lastName, pattern),
      ilike(schema.student.admissionNumber, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "firstName"
      ? schema.student.firstName
      : query.sortBy === "admissionNumber"
        ? schema.student.admissionNumber
        : schema.student.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.student)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.student)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateStudentInput {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  sectionId: string;
  admissionNumber: string;
  rollNumber?: string | undefined;
  firstName: string;
  lastName: string;
  gender?: "male" | "female" | "other" | undefined;
  dateOfBirth?: string | undefined;
  bloodGroup?: string | undefined;
  nationalId?: string | undefined;
  mobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  guardianName?: string | undefined;
  guardianRelation?: string | undefined;
  guardianMobile?: string | undefined;
  guardianEmail?: string | undefined;
  createdBy: string;
}

export async function insertStudent(input: CreateStudentInput): Promise<StudentRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.student)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create student - no row returned.");
  return row;
}

export interface UpdateStudentInput {
  rollNumber?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  gender?: "male" | "female" | "other" | undefined;
  dateOfBirth?: string | undefined;
  bloodGroup?: string | undefined;
  nationalId?: string | undefined;
  mobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  guardianName?: string | undefined;
  guardianRelation?: string | undefined;
  guardianMobile?: string | undefined;
  guardianEmail?: string | undefined;
}

export async function updateStudentRow(
  id: string,
  patch: UpdateStudentInput,
  updatedBy: string,
): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.student)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.student.id, id))
    .returning();
  return row ?? null;
}

export async function setStudentArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.student)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.student.id, id))
    .returning();
  return row ?? null;
}

export async function setStudentStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<StudentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.student)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.student.id, id))
    .returning();
  return row ?? null;
}

export async function setStudentPhoto(id: string, photoFileId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.student)
    .set({ photoFileId, updatedAt: new Date() })
    .where(eq(schema.student.id, id));
}

// --- Documents ---

export interface StudentDocumentRow {
  id: string;
  studentId: string;
  fileReferenceId: string;
  documentType: string | null;
  createdAt: Date;
}

export async function listStudentDocuments(studentId: string): Promise<StudentDocumentRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.studentDocument)
    .where(eq(schema.studentDocument.studentId, studentId));
}

export async function insertStudentDocument(input: {
  studentId: string;
  fileReferenceId: string;
  documentType?: string | undefined;
  createdBy: string;
}): Promise<StudentDocumentRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.studentDocument).values(input).returning();
  if (!row) throw new Error("Failed to record student document - no row returned.");
  return row;
}

export async function deleteStudentDocument(documentId: string, studentId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .delete(schema.studentDocument)
    .where(
      and(
        eq(schema.studentDocument.id, documentId),
        eq(schema.studentDocument.studentId, studentId),
      ),
    );
}
