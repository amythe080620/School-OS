import { eq, and, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListHomeworkQuery } from "@school-os/shared-validation";

/** Homework Repository (Phase 3, Task 3.2) - mirrors exam-repository.ts's structure. */

export interface HomeworkRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string | null;
  title: string;
  description: string | null;
  assignedDate: string;
  dueDate: string;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export interface HomeworkSubmissionRow {
  id: string;
  homeworkId: string;
  studentId: string;
  status: "pending" | "submitted" | "late" | "graded";
  submittedAt: Date | null;
  marksObtained: number | null;
  feedback: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function findHomeworkById(id: string): Promise<HomeworkRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.homework).where(eq(schema.homework.id, id)).limit(1);
  return row ?? null;
}

export interface ListHomeworkResult {
  rows: HomeworkRow[];
  total: number;
}

export async function listHomeworkRows(
  query: ListHomeworkQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListHomeworkResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.homework.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.homework.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.homework.branchId, effectiveBranchId));
  if (query.sectionId) conditions.push(eq(schema.homework.sectionId, query.sectionId));
  if (query.subjectId) conditions.push(eq(schema.homework.subjectId, query.subjectId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "dueDate" ? schema.homework.dueDate : schema.homework.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.homework)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.homework)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertHomework(input: {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId?: string | undefined;
  title: string;
  description?: string | undefined;
  assignedDate: string;
  dueDate: string;
  createdBy: string;
}): Promise<HomeworkRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.homework)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create homework - no row returned.");
  return row;
}

export async function updateHomeworkRow(
  id: string,
  patch: {
    title?: string | undefined;
    description?: string | undefined;
    dueDate?: string | undefined;
  },
  updatedBy: string,
): Promise<HomeworkRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.homework)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.homework.id, id))
    .returning();
  return row ?? null;
}

export async function setHomeworkArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<HomeworkRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.homework)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.homework.id, id))
    .returning();
  return row ?? null;
}

// --- Submissions ---

export async function listSubmissionsForHomework(
  homeworkId: string,
): Promise<HomeworkSubmissionRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.homeworkSubmission)
    .where(eq(schema.homeworkSubmission.homeworkId, homeworkId));
}

export async function findSubmission(
  homeworkId: string,
  studentId: string,
): Promise<HomeworkSubmissionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.homeworkSubmission)
    .where(
      and(
        eq(schema.homeworkSubmission.homeworkId, homeworkId),
        eq(schema.homeworkSubmission.studentId, studentId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function insertPendingSubmissions(
  entries: Array<{ homeworkId: string; studentId: string; createdBy: string }>,
): Promise<HomeworkSubmissionRow[]> {
  const db = getDatabaseClient();
  return db
    .insert(schema.homeworkSubmission)
    .values(entries.map((e) => ({ ...e, updatedBy: e.createdBy })))
    .returning();
}

export async function findSubmissionById(id: string): Promise<HomeworkSubmissionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.homeworkSubmission)
    .where(eq(schema.homeworkSubmission.id, id))
    .limit(1);
  return row ?? null;
}

export async function updateSubmission(
  id: string,
  patch: {
    status?: "pending" | "submitted" | "late" | "graded" | undefined;
    marksObtained?: number | undefined;
    feedback?: string | undefined;
    submittedAt?: Date | undefined;
  },
  updatedBy: string,
): Promise<HomeworkSubmissionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.homeworkSubmission)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.homeworkSubmission.id, id))
    .returning();
  return row ?? null;
}

export async function listSubmissionsForStudent(
  studentId: string,
): Promise<Array<HomeworkSubmissionRow & { title: string; dueDate: string }>> {
  const db = getDatabaseClient();
  return db
    .select({
      id: schema.homeworkSubmission.id,
      homeworkId: schema.homeworkSubmission.homeworkId,
      studentId: schema.homeworkSubmission.studentId,
      status: schema.homeworkSubmission.status,
      submittedAt: schema.homeworkSubmission.submittedAt,
      marksObtained: schema.homeworkSubmission.marksObtained,
      feedback: schema.homeworkSubmission.feedback,
      createdAt: schema.homeworkSubmission.createdAt,
      updatedAt: schema.homeworkSubmission.updatedAt,
      title: schema.homework.title,
      dueDate: schema.homework.dueDate,
    })
    .from(schema.homeworkSubmission)
    .innerJoin(schema.homework, eq(schema.homework.id, schema.homeworkSubmission.homeworkId))
    .where(eq(schema.homeworkSubmission.studentId, studentId))
    .orderBy(desc(schema.homework.dueDate));
}
