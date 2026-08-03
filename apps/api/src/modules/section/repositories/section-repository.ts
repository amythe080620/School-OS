import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListSectionsQuery } from "@school-os/shared-validation";

/** Section Repository (Task 2.5) - data access only, mirrors class-repository.ts's structure. */

export interface SectionRow {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity: number | null;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findSectionById(id: string): Promise<SectionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.section).where(eq(schema.section.id, id)).limit(1);
  return row ?? null;
}

export async function findSectionByCode(
  classId: string,
  academicSessionId: string,
  code: string,
): Promise<SectionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.section)
    .where(
      and(
        eq(schema.section.classId, classId),
        eq(schema.section.academicSessionId, academicSessionId),
        eq(schema.section.code, code),
      ),
    )
    .limit(1);
  return row ?? null;
}

export interface ListSectionsResult {
  rows: SectionRow[];
  total: number;
}

export async function listSections(
  query: ListSectionsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListSectionsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.section.isDeleted, false));
  if (query.status) conditions.push(eq(schema.section.status, query.status));
  if (query.academicSessionId)
    conditions.push(eq(schema.section.academicSessionId, query.academicSessionId));
  if (query.classId) conditions.push(eq(schema.section.classId, query.classId));

  if (restrictToBranchId) {
    conditions.push(eq(schema.section.branchId, restrictToBranchId));
  } else if (query.branchId) {
    conditions.push(eq(schema.section.branchId, query.branchId));
  }
  if (restrictToSchoolId) conditions.push(eq(schema.section.schoolId, restrictToSchoolId));

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.section.name, pattern),
      ilike(schema.section.code, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "name"
      ? schema.section.name
      : query.sortBy === "displayOrder"
        ? schema.section.displayOrder
        : schema.section.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.section)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.section)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateSectionInput {
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity?: number | undefined;
  createdBy: string;
}

export async function insertSection(input: CreateSectionInput): Promise<SectionRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.section)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create section - no row returned.");
  return row;
}

export interface UpdateSectionInput {
  name?: string | undefined;
  code?: string | undefined;
  displayOrder?: number | undefined;
  capacity?: number | undefined;
}

export async function updateSectionRow(
  id: string,
  patch: UpdateSectionInput,
  updatedBy: string,
): Promise<SectionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.section)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.section.id, id))
    .returning();
  return row ?? null;
}

export async function setSectionArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<SectionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.section)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.section.id, id))
    .returning();
  return row ?? null;
}

export async function setSectionStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<SectionRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.section)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.section.id, id))
    .returning();
  return row ?? null;
}
