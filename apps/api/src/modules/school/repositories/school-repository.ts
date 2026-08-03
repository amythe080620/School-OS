import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type { ListSchoolsQuery } from "@school-os/shared-validation";

/**
 * School Repository (Task 2.1).
 *
 * The first Repository layer built as its own file, separate from the
 * Service that orchestrates it - 06_DEVELOPMENT_RULES.md's Clean
 * Architecture chain (controllers -> services -> repositories -> Drizzle)
 * was always the target, but Tasks 1.7-1.9's modules blended
 * Repository+Service into one file for their much smaller data-access
 * needs. School Management's CRUD/search/filter/paginate/sort surface is
 * large enough to warrant the explicit split this task also asks for by
 * name ("School Repository" as its own deliverable). Contains ONLY
 * data-access logic - no business rules (slug uniqueness validation,
 * audit logging, tenant-match checks) live here; those belong to
 * school-service.ts.
 */

export interface SchoolRow {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus: "trial" | "active" | "suspended" | "cancelled";
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  logoFileId: string | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findSchoolById(id: string): Promise<SchoolRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.school).where(eq(schema.school.id, id)).limit(1);
  return row ?? null;
}

export async function findSchoolBySlug(slug: string): Promise<SchoolRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.school).where(eq(schema.school.slug, slug)).limit(1);
  return row ?? null;
}

export interface ListSchoolsResult {
  rows: SchoolRow[];
  total: number;
}

/**
 * List with search + filter + sort + pagination in one query
 * (04_API_STANDARDS.md Sections 10/13). Search matches name OR slug,
 * case-insensitively. Archived (soft-deleted) Schools are excluded unless
 * includeArchived is explicitly set (Task 2.1's Archive/Restore feature
 * needs to be able to list them too, e.g., an "Archived Schools" view).
 */
export async function listSchools(query: ListSchoolsQuery): Promise<ListSchoolsResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) {
    conditions.push(eq(schema.school.isDeleted, false));
  }
  if (query.status) {
    conditions.push(eq(schema.school.subscriptionStatus, query.status));
  }
  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.school.name, pattern),
      ilike(schema.school.slug, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const sortColumn = query.sortBy === "name" ? schema.school.name : schema.school.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.school)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.school)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface CreateSchoolInput {
  name: string;
  slug: string;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  createdBy: string;
}

export async function insertSchool(input: CreateSchoolInput): Promise<SchoolRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.school)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create school - no row returned.");
  return row;
}

export interface UpdateSchoolInput {
  name?: string | undefined;
  slug?: string | undefined;
  contactEmail?: string | undefined;
  contactPhone?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
}

export async function updateSchoolRow(
  id: string,
  patch: UpdateSchoolInput,
  updatedBy: string,
): Promise<SchoolRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.school)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.school.id, id))
    .returning();
  return row ?? null;
}

export async function setSchoolArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<SchoolRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.school)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.school.id, id))
    .returning();
  return row ?? null;
}

export async function setSchoolLogo(id: string, logoFileId: string): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.school)
    .set({ logoFileId, updatedAt: new Date() })
    .where(eq(schema.school.id, id));
}
