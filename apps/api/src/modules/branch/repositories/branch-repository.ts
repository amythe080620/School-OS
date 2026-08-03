import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListBranchesQuery } from "@school-os/shared-validation";

/** Branch Repository (Task 2.2) - data access only, mirrors school-repository.ts's structure. */

export interface BranchRow {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  status: "active" | "inactive";
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  timezone: string | null;
  workingHoursStart: string | null;
  workingHoursEnd: string | null;
  logoFileId: string | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findBranchById(id: string): Promise<BranchRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.branch).where(eq(schema.branch.id, id)).limit(1);
  return row ?? null;
}

export async function findBranchByCode(schoolId: string, code: string): Promise<BranchRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.branch)
    .where(and(eq(schema.branch.schoolId, schoolId), eq(schema.branch.code, code)))
    .limit(1);
  return row ?? null;
}

export interface ListBranchesResult {
  rows: BranchRow[];
  total: number;
}

export async function listBranches(
  query: ListBranchesQuery,
  restrictToSchoolId?: string,
): Promise<ListBranchesResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.branch.isDeleted, false));
  if (query.status) conditions.push(eq(schema.branch.status, query.status));
  // restrictToSchoolId (set by the Service for non-Super-Admin callers)
  // always wins over a client-supplied schoolId filter - a School Admin
  // cannot widen their own visibility by passing a different schoolId
  // query param.
  const effectiveSchoolId = restrictToSchoolId ?? query.schoolId;
  if (effectiveSchoolId) conditions.push(eq(schema.branch.schoolId, effectiveSchoolId));
  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.branch.name, pattern),
      ilike(schema.branch.code, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn = query.sortBy === "name" ? schema.branch.name : schema.branch.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.branch)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.branch)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateBranchInput {
  schoolId: string;
  name: string;
  code: string;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  timezone?: string | undefined;
  workingHoursStart?: string | undefined;
  workingHoursEnd?: string | undefined;
  createdBy: string;
}

export async function insertBranch(input: CreateBranchInput): Promise<BranchRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.branch)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create branch - no row returned.");
  return row;
}

export interface UpdateBranchInput {
  name?: string | undefined;
  code?: string | undefined;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  timezone?: string | undefined;
  workingHoursStart?: string | undefined;
  workingHoursEnd?: string | undefined;
}

export async function updateBranchRow(
  id: string,
  patch: UpdateBranchInput,
  updatedBy: string,
): Promise<BranchRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.branch)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.branch.id, id))
    .returning();
  return row ?? null;
}

export async function setBranchArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<BranchRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.branch)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.branch.id, id))
    .returning();
  return row ?? null;
}

export async function setBranchStatusRow(
  id: string,
  status: "active" | "inactive",
  updatedBy: string,
): Promise<BranchRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.branch)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.branch.id, id))
    .returning();
  return row ?? null;
}

export async function setBranchLogo(id: string, logoFileId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.branch)
    .set({ logoFileId, updatedAt: new Date() })
    .where(eq(schema.branch.id, id));
}
