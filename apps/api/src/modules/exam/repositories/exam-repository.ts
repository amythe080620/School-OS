import { eq, and, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListExamsQuery } from "@school-os/shared-validation";

/** Exam Repository (Phase 3, Task 3.2) - mirrors attendance-repository.ts's structure. */

export interface ExamRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  name: string;
  examType: "unit_test" | "mid_term" | "final" | "quiz" | "other";
  examDate: string;
  maxMarks: number;
  passingMarks: number | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export interface ExamResultRow {
  id: string;
  examId: string;
  studentId: string;
  marksObtained: number | null;
  remarks: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function findExamById(id: string): Promise<ExamRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.exam).where(eq(schema.exam.id, id)).limit(1);
  return row ?? null;
}

export interface ListExamsResult {
  rows: ExamRow[];
  total: number;
}

export async function listExams(
  query: ListExamsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListExamsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.exam.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.exam.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.exam.branchId, effectiveBranchId));
  if (query.sectionId) conditions.push(eq(schema.exam.sectionId, query.sectionId));
  if (query.subjectId) conditions.push(eq(schema.exam.subjectId, query.subjectId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn = query.sortBy === "examDate" ? schema.exam.examDate : schema.exam.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.exam)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.exam)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertExam(input: {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  name: string;
  examType: "unit_test" | "mid_term" | "final" | "quiz" | "other";
  examDate: string;
  maxMarks: number;
  passingMarks?: number | undefined;
  createdBy: string;
}): Promise<ExamRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.exam)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create exam - no row returned.");
  return row;
}

export async function updateExamRow(
  id: string,
  patch: {
    name?: string | undefined;
    examType?: "unit_test" | "mid_term" | "final" | "quiz" | "other" | undefined;
    examDate?: string | undefined;
    maxMarks?: number | undefined;
    passingMarks?: number | undefined;
  },
  updatedBy: string,
): Promise<ExamRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.exam)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.exam.id, id))
    .returning();
  return row ?? null;
}

export async function setExamArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<ExamRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.exam)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.exam.id, id))
    .returning();
  return row ?? null;
}

// --- Results ---

export async function listResultsForExam(examId: string): Promise<ExamResultRow[]> {
  const db = getDatabaseClient();
  return db.select().from(schema.examResult).where(eq(schema.examResult.examId, examId));
}

export async function findResult(examId: string, studentId: string): Promise<ExamResultRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.examResult)
    .where(and(eq(schema.examResult.examId, examId), eq(schema.examResult.studentId, studentId)))
    .limit(1);
  return row ?? null;
}

export async function upsertResult(input: {
  examId: string;
  studentId: string;
  marksObtained?: number | undefined;
  remarks?: string | undefined;
  createdBy: string;
}): Promise<ExamResultRow> {
  const db = getDatabaseClient();
  const existing = await findResult(input.examId, input.studentId);
  if (existing) {
    const [row] = await db
      .update(schema.examResult)
      .set({
        marksObtained: input.marksObtained,
        remarks: input.remarks,
        updatedBy: input.createdBy,
        updatedAt: new Date(),
      })
      .where(eq(schema.examResult.id, existing.id))
      .returning();
    if (!row) throw new Error("Failed to update exam result - no row returned.");
    return row;
  }
  const [row] = await db
    .insert(schema.examResult)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create exam result - no row returned.");
  return row;
}

export async function listResultsForStudent(
  studentId: string,
): Promise<Array<ExamResultRow & { examName: string; examDate: string; maxMarks: number }>> {
  const db = getDatabaseClient();
  return db
    .select({
      id: schema.examResult.id,
      examId: schema.examResult.examId,
      studentId: schema.examResult.studentId,
      marksObtained: schema.examResult.marksObtained,
      remarks: schema.examResult.remarks,
      createdAt: schema.examResult.createdAt,
      updatedAt: schema.examResult.updatedAt,
      examName: schema.exam.name,
      examDate: schema.exam.examDate,
      maxMarks: schema.exam.maxMarks,
    })
    .from(schema.examResult)
    .innerJoin(schema.exam, eq(schema.exam.id, schema.examResult.examId))
    .where(eq(schema.examResult.studentId, studentId))
    .orderBy(desc(schema.exam.examDate));
}
