import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListClassesQuery } from "@school-os/shared-validation";

/** Class Repository (Task 2.4) - data access only, mirrors branch-repository.ts's structure. */

export interface ClassRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity: number | null;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findClassById(id: string): Promise<ClassRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.schoolClass)
    .where(eq(schema.schoolClass.id, id))
    .limit(1);
  return row ?? null;
}

export async function findClassByCode(
  branchId: string,
  academicSessionId: string,
  code: string,
): Promise<ClassRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.schoolClass)
    .where(
      and(
        eq(schema.schoolClass.branchId, branchId),
        eq(schema.schoolClass.academicSessionId, academicSessionId),
        eq(schema.schoolClass.code, code),
      ),
    )
    .limit(1);
  return row ?? null;
}

export interface ListClassesResult {
  rows: ClassRow[];
  total: number;
}

export async function listClasses(
  query: ListClassesQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListClassesResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.schoolClass.isDeleted, false));
  if (query.status) conditions.push(eq(schema.schoolClass.status, query.status));
  if (query.academicSessionId)
    conditions.push(eq(schema.schoolClass.academicSessionId, query.academicSessionId));

  if (restrictToBranchId) {
    conditions.push(eq(schema.schoolClass.branchId, restrictToBranchId));
  } else if (query.branchId) {
    conditions.push(eq(schema.schoolClass.branchId, query.branchId));
  }
  if (restrictToSchoolId) conditions.push(eq(schema.schoolClass.schoolId, restrictToSchoolId));

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.schoolClass.name, pattern),
      ilike(schema.schoolClass.code, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "name"
      ? schema.schoolClass.name
      : query.sortBy === "displayOrder"
        ? schema.schoolClass.displayOrder
        : schema.schoolClass.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.schoolClass)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.schoolClass)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateClassInput {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity?: number | undefined;
  createdBy: string;
}

export async function insertClass(input: CreateClassInput): Promise<ClassRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.schoolClass)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create class - no row returned.");
  return row;
}

export interface UpdateClassInput {
  name?: string | undefined;
  code?: string | undefined;
  displayOrder?: number | undefined;
  capacity?: number | undefined;
}

export async function updateClassRow(
  id: string,
  patch: UpdateClassInput,
  updatedBy: string,
): Promise<ClassRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.schoolClass)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.schoolClass.id, id))
    .returning();
  return row ?? null;
}

export async function setClassArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<ClassRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.schoolClass)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.schoolClass.id, id))
    .returning();
  return row ?? null;
}

export async function setClassStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<ClassRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.schoolClass)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.schoolClass.id, id))
    .returning();
  return row ?? null;
}
