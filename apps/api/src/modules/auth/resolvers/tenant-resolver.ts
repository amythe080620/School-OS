import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Tenant Resolver (02_SYSTEM_ARCHITECTURE.md Section 4.4).
 *
 * Resolves the caller's School (and Branch, where applicable) from their
 * authenticated identity. This is the database-backed half of the Tenant
 * Context Middleware described in 02_SYSTEM_ARCHITECTURE.md Section 4.4 -
 * see the middleware.ts docblock for why this runs as a Route Handler
 * wrapper (guards/require-auth.ts) rather than literal Next.js Edge
 * middleware.
 *
 * Returns null if no resolvable, active tenant context exists - per
 * 02_SYSTEM_ARCHITECTURE.md Section 4.4: "any request that cannot be
 * resolved to a valid, active tenant context is rejected before reaching
 * business logic." Super Admins resolve to a context with schoolId null
 * (03_DATABASE_ARCHITECTURE.md Section 3.3's "stand outside the School
 * ownership model entirely"), which callers must handle explicitly, not a
 * failure case in itself.
 */

export interface TenantContext {
  userId: string;
  schoolId: string | null;
  branchId: string | null;
  isSuperAdmin: boolean;
}

export async function resolveTenantContext(userId: string): Promise<TenantContext | null> {
  const db = getDatabaseClient();

  const [account] = await db
    .select({
      id: schema.userAccount.id,
      schoolId: schema.userAccount.schoolId,
      branchId: schema.userAccount.branchId,
      isSuperAdmin: schema.userAccount.isSuperAdmin,
      isDeleted: schema.userAccount.isDeleted,
    })
    .from(schema.userAccount)
    .where(eq(schema.userAccount.id, userId))
    .limit(1);

  // No user_account row, or soft-deleted: no resolvable tenant context.
  // A Supabase Auth identity existing is not sufficient on its own - this
  // is precisely the "no tenant-less request path for authenticated
  // operations" guarantee (02_SYSTEM_ARCHITECTURE.md Section 4.4).
  if (!account || account.isDeleted) {
    return null;
  }

  // Non-Super-Admin accounts must have a School - a school_id-less,
  // non-Super-Admin account is a data-integrity anomaly, not a valid
  // "unresolved but retryable" state; treated identically to "no account."
  if (!account.isSuperAdmin && !account.schoolId) {
    return null;
  }

  return {
    userId: account.id,
    schoolId: account.schoolId,
    branchId: account.branchId,
    isSuperAdmin: account.isSuperAdmin,
  };
}
