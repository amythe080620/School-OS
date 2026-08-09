import { eq, and, ilike, or, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * User Repository (Task 2.10) - data access on the EXISTING user_account
 * table (Task 1.6), not a new schema. Mirrors every prior module's
 * Repository structure for consistency, but there is no migration here -
 * "reuse the existing... database" (Task 2.10) is taken literally.
 */

export interface UserRow {
  id: string;
  schoolId: string | null;
  branchId: string | null;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  avatarFileId: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.userAccount)
    .where(eq(schema.userAccount.id, id))
    .limit(1);
  return row ?? null;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.userAccount)
    .where(eq(schema.userAccount.email, email))
    .limit(1);
  return row ?? null;
}

export interface ListUsersQuery {
  page: number;
  pageSize: number;
  search?: string | undefined;
  branchId?: string | undefined;
  includeArchived: boolean;
  sortBy: "fullName" | "createdAt";
  sortOrder: "asc" | "desc";
}

export interface ListUsersResult {
  rows: UserRow[];
  total: number;
}

export async function listUsers(
  query: ListUsersQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListUsersResult> {
  const db = getDatabaseClient();

  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.userAccount.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.userAccount.schoolId, restrictToSchoolId));

  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.userAccount.branchId, effectiveBranchId));

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCondition = or(
      ilike(schema.userAccount.fullName, pattern),
      ilike(schema.userAccount.email, pattern),
    );
    if (searchCondition) conditions.push(searchCondition);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "fullName" ? schema.userAccount.fullName : schema.userAccount.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.userAccount)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.userAccount)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export interface UpdateUserInput {
  fullName?: string | undefined;
  branchId?: string | null | undefined;
}

export async function updateUserRow(
  id: string,
  patch: UpdateUserInput,
  updatedBy: string,
): Promise<UserRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.userAccount)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.userAccount.id, id))
    .returning();
  return row ?? null;
}

export async function setUserArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<UserRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.userAccount)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.userAccount.id, id))
    .returning();
  return row ?? null;
}

export async function insertUserAccount(input: {
  id: string;
  schoolId: string | null;
  branchId: string | null;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  createdBy: string;
}): Promise<UserRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.userAccount)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create user account - no row returned.");
  return row;
}

// --- Role lookups (reuses the existing role/user_role tables, Task 1.8) ---

export interface UserRoleRow {
  roleId: string;
  roleName: string;
  roleDisplayName: string;
}

export async function listRolesForUser(userId: string): Promise<UserRoleRow[]> {
  const db = getDatabaseClient();
  return db
    .select({
      roleId: schema.role.id,
      roleName: schema.role.name,
      roleDisplayName: schema.role.displayName,
    })
    .from(schema.userRole)
    .innerJoin(schema.role, eq(schema.role.id, schema.userRole.roleId))
    .where(eq(schema.userRole.userId, userId));
}

export async function findRoleByName(name: string) {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.role).where(eq(schema.role.name, name)).limit(1);
  return row ?? null;
}

export async function listAllRoles() {
  const db = getDatabaseClient();
  return db.select().from(schema.role);
}
