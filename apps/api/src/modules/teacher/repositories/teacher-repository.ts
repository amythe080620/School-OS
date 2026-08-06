import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListTeachersQuery } from "@school-os/shared-validation";

/** Teacher Repository (Task 2.7) - data access only, mirrors branch-repository.ts's structure. */

export interface TeacherRow {
  id: string;
  schoolId: string;
  branchId: string;
  teacherCode: string;
  employeeId: string;
  fullName: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  mobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  qualification: string | null;
  experienceYears: number | null;
  joiningDate: string | null;
  designation: string | null;
  department: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findTeacherById(id: string): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.teacher).where(eq(schema.teacher.id, id)).limit(1);
  return row ?? null;
}

export async function findTeacherByCode(
  schoolId: string,
  teacherCode: string,
): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.teacher)
    .where(and(eq(schema.teacher.schoolId, schoolId), eq(schema.teacher.teacherCode, teacherCode)))
    .limit(1);
  return row ?? null;
}

export async function findTeacherByEmployeeId(
  schoolId: string,
  employeeId: string,
): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.teacher)
    .where(and(eq(schema.teacher.schoolId, schoolId), eq(schema.teacher.employeeId, employeeId)))
    .limit(1);
  return row ?? null;
}

export interface ListTeachersResult {
  rows: TeacherRow[];
  total: number;
}

export async function listTeachers(
  query: ListTeachersQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListTeachersResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.teacher.isDeleted, false));
  if (query.status) conditions.push(eq(schema.teacher.status, query.status));
  if (query.department) conditions.push(eq(schema.teacher.department, query.department));

  if (restrictToBranchId) {
    conditions.push(eq(schema.teacher.branchId, restrictToBranchId));
  } else if (query.branchId) {
    conditions.push(eq(schema.teacher.branchId, query.branchId));
  }
  if (restrictToSchoolId) conditions.push(eq(schema.teacher.schoolId, restrictToSchoolId));

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.teacher.fullName, pattern),
      ilike(schema.teacher.teacherCode, pattern),
      ilike(schema.teacher.employeeId, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "fullName"
      ? schema.teacher.fullName
      : query.sortBy === "joiningDate"
        ? schema.teacher.joiningDate
        : schema.teacher.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.teacher)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.teacher)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateTeacherInput {
  schoolId: string;
  branchId: string;
  teacherCode: string;
  employeeId: string;
  fullName: string;
  gender?: "male" | "female" | "other" | undefined;
  dateOfBirth?: string | undefined;
  mobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  qualification?: string | undefined;
  experienceYears?: number | undefined;
  joiningDate?: string | undefined;
  designation?: string | undefined;
  department?: string | undefined;
  createdBy: string;
}

export async function insertTeacher(input: CreateTeacherInput): Promise<TeacherRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.teacher)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create teacher - no row returned.");
  return row;
}

export interface UpdateTeacherInput {
  teacherCode?: string | undefined;
  employeeId?: string | undefined;
  fullName?: string | undefined;
  gender?: "male" | "female" | "other" | undefined;
  dateOfBirth?: string | undefined;
  mobileNumber?: string | undefined;
  email?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  qualification?: string | undefined;
  experienceYears?: number | undefined;
  joiningDate?: string | undefined;
  designation?: string | undefined;
  department?: string | undefined;
}

export async function updateTeacherRow(
  id: string,
  patch: UpdateTeacherInput,
  updatedBy: string,
): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.teacher)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.teacher.id, id))
    .returning();
  return row ?? null;
}

export async function setTeacherArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.teacher)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.teacher.id, id))
    .returning();
  return row ?? null;
}

export async function setTeacherStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<TeacherRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.teacher)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.teacher.id, id))
    .returning();
  return row ?? null;
}

export async function setTeacherPhoto(id: string, photoFileId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.teacher)
    .set({ photoFileId, updatedAt: new Date() })
    .where(eq(schema.teacher.id, id));
}

// --- Subject mapping junction ---

export interface TeacherSubjectRow {
  id: string;
  teacherId: string;
  subjectId: string;
  academicSessionId: string;
  createdAt: Date;
}

export async function listTeacherSubjects(teacherId: string): Promise<TeacherSubjectRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.teacherSubject)
    .where(eq(schema.teacherSubject.teacherId, teacherId));
}

export async function findTeacherSubject(
  teacherId: string,
  subjectId: string,
  academicSessionId: string,
): Promise<TeacherSubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.teacherSubject)
    .where(
      and(
        eq(schema.teacherSubject.teacherId, teacherId),
        eq(schema.teacherSubject.subjectId, subjectId),
        eq(schema.teacherSubject.academicSessionId, academicSessionId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function insertTeacherSubject(input: {
  teacherId: string;
  subjectId: string;
  academicSessionId: string;
  createdBy: string;
}): Promise<TeacherSubjectRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.teacherSubject)
    .values(input)
    .onConflictDoNothing({
      target: [
        schema.teacherSubject.teacherId,
        schema.teacherSubject.subjectId,
        schema.teacherSubject.academicSessionId,
      ],
    })
    .returning();
  if (row) return row;
  return findTeacherSubject(input.teacherId, input.subjectId, input.academicSessionId);
}

export async function deleteTeacherSubject(
  teacherId: string,
  subjectId: string,
  academicSessionId: string,
): Promise<void> {
  const db = getDatabaseClient();
  await db
    .delete(schema.teacherSubject)
    .where(
      and(
        eq(schema.teacherSubject.teacherId, teacherId),
        eq(schema.teacherSubject.subjectId, subjectId),
        eq(schema.teacherSubject.academicSessionId, academicSessionId),
      ),
    );
}
