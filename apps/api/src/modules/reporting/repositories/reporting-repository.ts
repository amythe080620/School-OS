import { eq, and, gte, lte, inArray, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Reporting Repository (Phase 6) - read-only aggregation queries only.
 * No new business tables; every query reads existing tenant-scoped
 * tables from Phases 1-5, using server-side COUNT/SUM/AVG rather than
 * pulling raw rows into the application layer to aggregate (Section
 * 6.4's Query Optimization Philosophy).
 */

// --- Management Dashboard ---

export async function getDashboardCounts(schoolId: string, branchId?: string) {
  const db = getDatabaseClient();

  const studentWhere = branchId
    ? and(
        eq(schema.student.schoolId, schoolId),
        eq(schema.student.branchId, branchId),
        eq(schema.student.isDeleted, false),
      )
    : and(eq(schema.student.schoolId, schoolId), eq(schema.student.isDeleted, false));
  const teacherWhere = branchId
    ? and(
        eq(schema.teacher.schoolId, schoolId),
        eq(schema.teacher.branchId, branchId),
        eq(schema.teacher.isDeleted, false),
      )
    : and(eq(schema.teacher.schoolId, schoolId), eq(schema.teacher.isDeleted, false));
  const invoiceWhere = branchId
    ? and(
        eq(schema.invoice.schoolId, schoolId),
        eq(schema.invoice.branchId, branchId),
        eq(schema.invoice.isDeleted, false),
      )
    : and(eq(schema.invoice.schoolId, schoolId), eq(schema.invoice.isDeleted, false));

  const [studentCount, teacherCount, invoiceAgg, announcementCountResult] = await Promise.all([
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.student)
      .where(studentWhere),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.teacher)
      .where(teacherWhere),
    db
      .select({
        totalInvoiced: sqlOp<string>`COALESCE(SUM(${schema.invoice.amount}), 0)::text`,
        outstandingCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.invoice.status} != 'paid')::int`,
      })
      .from(schema.invoice)
      .where(invoiceWhere),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.announcement)
      .where(
        branchId
          ? and(
              eq(schema.announcement.schoolId, schoolId),
              eq(schema.announcement.branchId, branchId),
              eq(schema.announcement.isDeleted, false),
            )
          : and(
              eq(schema.announcement.schoolId, schoolId),
              eq(schema.announcement.isDeleted, false),
            ),
      ),
  ]);

  const totalPaidResult = await db
    .select({ totalPaid: sqlOp<string>`COALESCE(SUM(${schema.payment.amount}), 0)::text` })
    .from(schema.payment)
    .where(
      branchId
        ? and(eq(schema.payment.schoolId, schoolId), eq(schema.payment.branchId, branchId))
        : eq(schema.payment.schoolId, schoolId),
    );

  return {
    studentCount: studentCount[0]?.count ?? 0,
    teacherCount: teacherCount[0]?.count ?? 0,
    totalInvoiced: invoiceAgg[0]?.totalInvoiced ?? "0",
    totalCollected: totalPaidResult[0]?.totalPaid ?? "0",
    outstandingInvoiceCount: invoiceAgg[0]?.outstandingCount ?? 0,
    announcementCount: announcementCountResult[0]?.count ?? 0,
  };
}

export async function getTodayAttendanceRate(
  schoolId: string,
  branchId: string | undefined,
  today: string,
) {
  const db = getDatabaseClient();
  const sessionWhere = branchId
    ? and(
        eq(schema.attendanceSession.schoolId, schoolId),
        eq(schema.attendanceSession.branchId, branchId),
        eq(schema.attendanceSession.attendanceDate, today),
      )
    : and(
        eq(schema.attendanceSession.schoolId, schoolId),
        eq(schema.attendanceSession.attendanceDate, today),
      );

  const [row] = await db
    .select({
      present: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'present')::int`,
      total: sqlOp<number>`count(*)::int`,
    })
    .from(schema.attendanceRecord)
    .innerJoin(
      schema.attendanceSession,
      eq(schema.attendanceSession.id, schema.attendanceRecord.attendanceSessionId),
    )
    .where(sessionWhere);

  return { present: row?.present ?? 0, total: row?.total ?? 0 };
}

// --- Student Report ---

export interface StudentReportRow {
  id: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  sectionId: string;
  attendancePresentCount: number;
  attendanceTotalCount: number;
  examAverageMarks: string | null;
  outstandingFeeAmount: string;
}

export async function getStudentReportRows(
  schoolId: string,
  branchId: string | undefined,
  sectionId: string | undefined,
  search: string | undefined,
  page: number,
  pageSize: number,
): Promise<{ rows: StudentReportRow[]; total: number }> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [
    eq(schema.student.schoolId, schoolId),
    eq(schema.student.isDeleted, false),
  ];
  if (branchId) conditions.push(eq(schema.student.branchId, branchId));
  if (sectionId) conditions.push(eq(schema.student.sectionId, sectionId));
  if (search) {
    conditions.push(
      sqlOp`(${schema.student.firstName} ILIKE ${"%" + search + "%"} OR ${schema.student.lastName} ILIKE ${"%" + search + "%"} OR ${schema.student.admissionNumber} ILIKE ${"%" + search + "%"})`,
    );
  }
  const whereClause = and(...conditions);

  const [totalResult, students] = await Promise.all([
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.student)
      .where(whereClause),
    db
      .select({
        id: schema.student.id,
        firstName: schema.student.firstName,
        lastName: schema.student.lastName,
        admissionNumber: schema.student.admissionNumber,
        sectionId: schema.student.sectionId,
      })
      .from(schema.student)
      .where(whereClause)
      .orderBy(schema.student.firstName)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  if (students.length === 0) return { rows: [], total: totalResult[0]?.count ?? 0 };
  const studentIds = students.map((s) => s.id);

  const [attendanceRows, examRows, feeRows] = await Promise.all([
    db
      .select({
        studentId: schema.attendanceRecord.studentId,
        present: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'present')::int`,
        total: sqlOp<number>`count(*)::int`,
      })
      .from(schema.attendanceRecord)
      .where(inArray(schema.attendanceRecord.studentId, studentIds))
      .groupBy(schema.attendanceRecord.studentId),
    db
      .select({
        studentId: schema.examResult.studentId,
        avgMarks: sqlOp<string>`COALESCE(AVG(${schema.examResult.marksObtained}), 0)::text`,
      })
      .from(schema.examResult)
      .where(inArray(schema.examResult.studentId, studentIds))
      .groupBy(schema.examResult.studentId),
    db
      .select({
        studentId: schema.feeAssignment.studentId,
        outstanding: sqlOp<string>`COALESCE(SUM(${schema.invoice.amount} - COALESCE(payment_totals.paid, 0)), 0)::text`,
      })
      .from(schema.feeAssignment)
      .innerJoin(schema.invoice, eq(schema.invoice.feeAssignmentId, schema.feeAssignment.id))
      .leftJoin(
        sqlOp`(SELECT invoice_id, SUM(amount) AS paid FROM payment GROUP BY invoice_id) AS payment_totals`,
        sqlOp`payment_totals.invoice_id = ${schema.invoice.id}`,
      )
      .where(
        and(
          inArray(schema.feeAssignment.studentId, studentIds),
          sqlOp`${schema.invoice.status} != 'paid'`,
          eq(schema.invoice.isDeleted, false),
        ),
      )
      .groupBy(schema.feeAssignment.studentId),
  ]);

  const attendanceByStudent = new Map(attendanceRows.map((r) => [r.studentId, r]));
  const examByStudent = new Map(examRows.map((r) => [r.studentId, r.avgMarks]));
  const feeByStudent = new Map(feeRows.map((r) => [r.studentId, r.outstanding]));

  const rows: StudentReportRow[] = students.map((s) => ({
    ...s,
    attendancePresentCount: attendanceByStudent.get(s.id)?.present ?? 0,
    attendanceTotalCount: attendanceByStudent.get(s.id)?.total ?? 0,
    examAverageMarks: examByStudent.get(s.id) ?? null,
    outstandingFeeAmount: feeByStudent.get(s.id) ?? "0",
  }));

  return { rows, total: totalResult[0]?.count ?? 0 };
}

// --- Attendance Report ---

export async function getAttendanceReportAggregate(
  schoolId: string,
  branchId: string | undefined,
  sectionId: string | undefined,
  fromDate: string | undefined,
  toDate: string | undefined,
) {
  const db = getDatabaseClient();
  const conditions: SQL[] = [eq(schema.attendanceSession.schoolId, schoolId)];
  if (branchId) conditions.push(eq(schema.attendanceSession.branchId, branchId));
  if (sectionId) conditions.push(eq(schema.attendanceSession.sectionId, sectionId));
  if (fromDate) conditions.push(gte(schema.attendanceSession.attendanceDate, fromDate));
  if (toDate) conditions.push(lte(schema.attendanceSession.attendanceDate, toDate));

  const [overall] = await db
    .select({
      present: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'present')::int`,
      absent: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'absent')::int`,
      late: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'late')::int`,
      excused: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'excused')::int`,
      total: sqlOp<number>`count(*)::int`,
    })
    .from(schema.attendanceRecord)
    .innerJoin(
      schema.attendanceSession,
      eq(schema.attendanceSession.id, schema.attendanceRecord.attendanceSessionId),
    )
    .where(and(...conditions));

  const byDate = await db
    .select({
      date: schema.attendanceSession.attendanceDate,
      present: sqlOp<number>`count(*) FILTER (WHERE ${schema.attendanceRecord.status} = 'present')::int`,
      total: sqlOp<number>`count(*)::int`,
    })
    .from(schema.attendanceRecord)
    .innerJoin(
      schema.attendanceSession,
      eq(schema.attendanceSession.id, schema.attendanceRecord.attendanceSessionId),
    )
    .where(and(...conditions))
    .groupBy(schema.attendanceSession.attendanceDate)
    .orderBy(schema.attendanceSession.attendanceDate);

  return {
    overall: overall ?? { present: 0, absent: 0, late: 0, excused: 0, total: 0 },
    byDate,
  };
}

// --- Academic Report ---

export async function getAcademicReportAggregate(
  schoolId: string,
  branchId: string | undefined,
  sectionId: string | undefined,
  subjectId: string | undefined,
) {
  const db = getDatabaseClient();
  const examConditions: SQL[] = [
    eq(schema.exam.schoolId, schoolId),
    eq(schema.exam.isDeleted, false),
  ];
  if (branchId) examConditions.push(eq(schema.exam.branchId, branchId));
  if (sectionId) examConditions.push(eq(schema.exam.sectionId, sectionId));
  if (subjectId) examConditions.push(eq(schema.exam.subjectId, subjectId));

  const examSummary = await db
    .select({
      examId: schema.exam.id,
      examName: schema.exam.name,
      maxMarks: schema.exam.maxMarks,
      avgMarks: sqlOp<string>`COALESCE(AVG(${schema.examResult.marksObtained}), 0)::text`,
      resultCount: sqlOp<number>`count(${schema.examResult.id})::int`,
      passCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.examResult.marksObtained} >= ${schema.exam.passingMarks})::int`,
    })
    .from(schema.exam)
    .leftJoin(schema.examResult, eq(schema.examResult.examId, schema.exam.id))
    .where(and(...examConditions))
    .groupBy(schema.exam.id, schema.exam.name, schema.exam.maxMarks)
    .orderBy(schema.exam.examDate);

  const homeworkConditions: SQL[] = [
    eq(schema.homework.schoolId, schoolId),
    eq(schema.homework.isDeleted, false),
  ];
  if (branchId) homeworkConditions.push(eq(schema.homework.branchId, branchId));
  if (sectionId) homeworkConditions.push(eq(schema.homework.sectionId, sectionId));
  if (subjectId) homeworkConditions.push(eq(schema.homework.subjectId, subjectId));

  const [homeworkSummary] = await db
    .select({
      totalAssigned: sqlOp<number>`count(*)::int`,
      submittedCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.homeworkSubmission.status} IN ('submitted', 'late', 'graded'))::int`,
    })
    .from(schema.homeworkSubmission)
    .innerJoin(schema.homework, eq(schema.homework.id, schema.homeworkSubmission.homeworkId))
    .where(and(...homeworkConditions));

  return {
    exams: examSummary,
    homework: homeworkSummary ?? { totalAssigned: 0, submittedCount: 0 },
  };
}

// --- Fee Report ---

export async function getFeeReportAggregate(
  schoolId: string,
  branchId: string | undefined,
  fromDate: string | undefined,
  toDate: string | undefined,
) {
  const db = getDatabaseClient();
  const invoiceConditions: SQL[] = [
    eq(schema.invoice.schoolId, schoolId),
    eq(schema.invoice.isDeleted, false),
  ];
  if (branchId) invoiceConditions.push(eq(schema.invoice.branchId, branchId));

  const [invoiceSummary] = await db
    .select({
      totalInvoiced: sqlOp<string>`COALESCE(SUM(${schema.invoice.amount}), 0)::text`,
      paidCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.invoice.status} = 'paid')::int`,
      partialCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.invoice.status} = 'partially_paid')::int`,
      unpaidCount: sqlOp<number>`count(*) FILTER (WHERE ${schema.invoice.status} = 'unpaid')::int`,
    })
    .from(schema.invoice)
    .where(and(...invoiceConditions));

  const paymentConditions: SQL[] = [eq(schema.payment.schoolId, schoolId)];
  if (branchId) paymentConditions.push(eq(schema.payment.branchId, branchId));
  if (fromDate) paymentConditions.push(gte(schema.payment.paymentDate, fromDate));
  if (toDate) paymentConditions.push(lte(schema.payment.paymentDate, toDate));

  const [paymentSummary] = await db
    .select({
      totalCollected: sqlOp<string>`COALESCE(SUM(${schema.payment.amount}), 0)::text`,
      paymentCount: sqlOp<number>`count(*)::int`,
    })
    .from(schema.payment)
    .where(and(...paymentConditions));

  const byMethod = await db
    .select({
      method: schema.payment.paymentMethod,
      total: sqlOp<string>`COALESCE(SUM(${schema.payment.amount}), 0)::text`,
    })
    .from(schema.payment)
    .where(and(...paymentConditions))
    .groupBy(schema.payment.paymentMethod);

  return {
    invoiceSummary: invoiceSummary ?? {
      totalInvoiced: "0",
      paidCount: 0,
      partialCount: 0,
      unpaidCount: 0,
    },
    paymentSummary: paymentSummary ?? { totalCollected: "0", paymentCount: 0 },
    byMethod,
  };
}

// --- Teacher Report ---

export interface TeacherReportRow {
  id: string;
  fullName: string;
  branchId: string;
  attendanceSessionsMarked: number;
  homeworkAssigned: number;
}

export async function getTeacherReportRows(
  schoolId: string,
  branchId: string | undefined,
  page: number,
  pageSize: number,
): Promise<{ rows: TeacherReportRow[]; total: number }> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [
    eq(schema.teacher.schoolId, schoolId),
    eq(schema.teacher.isDeleted, false),
  ];
  if (branchId) conditions.push(eq(schema.teacher.branchId, branchId));
  const whereClause = and(...conditions);

  const [totalResult, teachers] = await Promise.all([
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.teacher)
      .where(whereClause),
    db
      .select({
        id: schema.teacher.id,
        fullName: schema.teacher.fullName,
        branchId: schema.teacher.branchId,
      })
      .from(schema.teacher)
      .where(whereClause)
      .orderBy(schema.teacher.fullName)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  if (teachers.length === 0) return { rows: [], total: totalResult[0]?.count ?? 0 };
  const teacherIds = teachers.map((t) => t.id);

  // Attribution is via the direct teacherId FK on Attendance
  // Sessions/Homework (Exam has no such FK, so it's correctly omitted
  // here rather than approximated with a misleading Branch-wide count).
  const [attendanceRows, homeworkRows] = await Promise.all([
    db
      .select({
        teacherId: schema.attendanceSession.teacherId,
        count: sqlOp<number>`count(*)::int`,
      })
      .from(schema.attendanceSession)
      .where(inArray(schema.attendanceSession.teacherId, teacherIds))
      .groupBy(schema.attendanceSession.teacherId),
    db
      .select({
        teacherId: schema.homework.teacherId,
        count: sqlOp<number>`count(*)::int`,
      })
      .from(schema.homework)
      .where(inArray(schema.homework.teacherId, teacherIds))
      .groupBy(schema.homework.teacherId),
  ]);

  const attendanceByTeacher = new Map(attendanceRows.map((r) => [r.teacherId, r.count]));
  const homeworkByTeacher = new Map(homeworkRows.map((r) => [r.teacherId, r.count]));

  const rows: TeacherReportRow[] = teachers.map((t) => ({
    ...t,
    attendanceSessionsMarked: attendanceByTeacher.get(t.id) ?? 0,
    homeworkAssigned: homeworkByTeacher.get(t.id) ?? 0,
  }));

  return { rows, total: totalResult[0]?.count ?? 0 };
}
