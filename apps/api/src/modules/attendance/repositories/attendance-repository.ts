import { eq, and, gte, lte, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListAttendanceSessionsQuery } from "@school-os/shared-validation";

/** Attendance Repository (Phase 3, Task 3.1) - data access only, mirrors student-repository.ts's structure. */

export interface AttendanceSessionRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string | null;
  attendanceDate: string;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export interface AttendanceRecordRow {
  id: string;
  attendanceSessionId: string;
  studentId: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function findSessionById(id: string): Promise<AttendanceSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.attendanceSession)
    .where(eq(schema.attendanceSession.id, id))
    .limit(1);
  return row ?? null;
}

export async function findSessionBySectionSubjectDate(
  sectionId: string,
  subjectId: string,
  attendanceDate: string,
): Promise<AttendanceSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.attendanceSession)
    .where(
      and(
        eq(schema.attendanceSession.sectionId, sectionId),
        eq(schema.attendanceSession.subjectId, subjectId),
        eq(schema.attendanceSession.attendanceDate, attendanceDate),
      ),
    )
    .limit(1);
  return row ?? null;
}

export interface ListSessionsResult {
  rows: AttendanceSessionRow[];
  total: number;
}

export async function listSessions(
  query: ListAttendanceSessionsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListSessionsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.attendanceSession.isDeleted, false));
  if (restrictToSchoolId)
    conditions.push(eq(schema.attendanceSession.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.attendanceSession.branchId, effectiveBranchId));
  if (query.sectionId) conditions.push(eq(schema.attendanceSession.sectionId, query.sectionId));
  if (query.subjectId) conditions.push(eq(schema.attendanceSession.subjectId, query.subjectId));
  if (query.fromDate) conditions.push(gte(schema.attendanceSession.attendanceDate, query.fromDate));
  if (query.toDate) conditions.push(lte(schema.attendanceSession.attendanceDate, query.toDate));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "attendanceDate"
      ? schema.attendanceSession.attendanceDate
      : schema.attendanceSession.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.attendanceSession)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.attendanceSession)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertSession(input: {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId?: string | undefined;
  attendanceDate: string;
  createdBy: string;
}): Promise<AttendanceSessionRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.attendanceSession)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create attendance session - no row returned.");
  return row;
}

export async function setSessionArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<AttendanceSessionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.attendanceSession)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.attendanceSession.id, id))
    .returning();
  return row ?? null;
}

// --- Records ---

export async function listRecordsForSession(
  attendanceSessionId: string,
): Promise<AttendanceRecordRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.attendanceRecord)
    .where(eq(schema.attendanceRecord.attendanceSessionId, attendanceSessionId));
}

export async function insertRecords(
  entries: Array<{
    attendanceSessionId: string;
    studentId: string;
    status: "present" | "absent" | "late" | "excused";
    remarks?: string | undefined;
    createdBy: string;
  }>,
): Promise<AttendanceRecordRow[]> {
  const db = getDatabaseClient();
  return db
    .insert(schema.attendanceRecord)
    .values(entries.map((e) => ({ ...e, updatedBy: e.createdBy })))
    .returning();
}

export async function updateRecord(
  id: string,
  patch: {
    status?: "present" | "absent" | "late" | "excused" | undefined;
    remarks?: string | undefined;
  },
  updatedBy: string,
): Promise<AttendanceRecordRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.attendanceRecord)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.attendanceRecord.id, id))
    .returning();
  return row ?? null;
}

export async function findRecordById(id: string): Promise<AttendanceRecordRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.attendanceRecord)
    .where(eq(schema.attendanceRecord.id, id))
    .limit(1);
  return row ?? null;
}

/** For a Student/Parent's attendance history view - joins across sessions within an optional date range. */
export async function listRecordsForStudent(
  studentId: string,
  fromDate?: string,
  toDate?: string,
): Promise<
  Array<AttendanceRecordRow & { attendanceDate: string; subjectId: string; sectionId: string }>
> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [eq(schema.attendanceRecord.studentId, studentId)];
  if (fromDate) conditions.push(gte(schema.attendanceSession.attendanceDate, fromDate));
  if (toDate) conditions.push(lte(schema.attendanceSession.attendanceDate, toDate));

  return db
    .select({
      id: schema.attendanceRecord.id,
      attendanceSessionId: schema.attendanceRecord.attendanceSessionId,
      studentId: schema.attendanceRecord.studentId,
      status: schema.attendanceRecord.status,
      remarks: schema.attendanceRecord.remarks,
      createdAt: schema.attendanceRecord.createdAt,
      updatedAt: schema.attendanceRecord.updatedAt,
      attendanceDate: schema.attendanceSession.attendanceDate,
      subjectId: schema.attendanceSession.subjectId,
      sectionId: schema.attendanceSession.sectionId,
    })
    .from(schema.attendanceRecord)
    .innerJoin(
      schema.attendanceSession,
      eq(schema.attendanceSession.id, schema.attendanceRecord.attendanceSessionId),
    )
    .where(and(...conditions))
    .orderBy(desc(schema.attendanceSession.attendanceDate));
}
