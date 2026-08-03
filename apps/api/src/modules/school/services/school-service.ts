import {
  findSchoolById,
  findSchoolBySlug,
  listSchools as repoListSchools,
  insertSchool,
  updateSchoolRow,
  setSchoolArchived,
  setSchoolLogo,
  type SchoolRow,
} from "../repositories/school-repository";
import { insertDefaultSchoolSettings } from "../repositories/school-settings-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateSchoolRequest,
  UpdateSchoolRequest,
  ListSchoolsQuery,
} from "@school-os/shared-validation";

/**
 * School Service (Task 2.1).
 *
 * Orchestrates the Repository layer with business rules the Repository
 * deliberately does not know about: slug uniqueness, the tenant-match
 * check (a non-Super-Admin caller may only read/update their OWN school -
 * this IS the concrete "Tenant-match check," step 3 of the Authorization
 * Flow, that requirePermission's docblock (Task 1.8) always deferred to a
 * real resource), and audit logging for every mutation
 * (09_SECURITY_GUIDE.md Section 21).
 */

export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`The slug "${slug}" is already in use by another School.`);
    this.name = "SlugTakenError";
  }
}

export class CrossTenantSchoolAccessError extends Error {
  constructor() {
    super("You do not have access to this School.");
    this.name = "CrossTenantSchoolAccessError";
  }
}

/**
 * Enforces the tenant-match check: Super Admin may access any School;
 * every other caller may only access their own. Returns the School row
 * on success, throws CrossTenantSchoolAccessError otherwise - callers
 * never need to remember this check themselves.
 */
async function getOwnedSchoolOrThrow(
  schoolId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolRow> {
  const school = await findSchoolById(schoolId);
  if (!school || school.isDeleted) {
    throw new CrossTenantSchoolAccessError(); // uniform not-found-or-denied, per 09_SECURITY_GUIDE.md Section 5.4
  }
  if (!callerIsSuperAdmin && school.id !== callerSchoolId) {
    throw new CrossTenantSchoolAccessError();
  }
  return school;
}

/** Create (Task 2.1: Super Admin only, enforced by requirePermission("school:create") at the route level - this function trusts that check already ran). */
export async function createSchool(
  input: CreateSchoolRequest,
  actorUserId: string,
): Promise<SchoolRow> {
  const existing = await findSchoolBySlug(input.slug);
  if (existing) {
    throw new SlugTakenError(input.slug);
  }

  const school = await insertSchool({ ...input, createdBy: actorUserId });
  await insertDefaultSchoolSettings(school.id);

  await recordAuthAuditEntry({
    action: "school_created",
    actorUserId,
    schoolId: school.id,
    metadata: { name: school.name, slug: school.slug },
  });

  return school;
}

export async function getSchool(
  schoolId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolRow> {
  return getOwnedSchoolOrThrow(schoolId, callerSchoolId, callerIsSuperAdmin);
}

export async function listSchoolsForCaller(
  query: ListSchoolsQuery,
  callerIsSuperAdmin: boolean,
  callerSchoolId: string | null,
) {
  // Non-Super-Admin callers only ever see their own School - the list
  // endpoint's tenant-match check is a filter, not a per-row throw,
  // since "list" naturally degrades to "list the one I can see" rather
  // than being an error condition.
  if (!callerIsSuperAdmin) {
    if (!callerSchoolId) return { rows: [], total: 0 };
    const school = await findSchoolById(callerSchoolId);
    return school ? { rows: [school], total: 1 } : { rows: [], total: 0 };
  }
  return repoListSchools(query);
}

export async function updateSchool(
  schoolId: string,
  patch: UpdateSchoolRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolRow> {
  await getOwnedSchoolOrThrow(schoolId, callerSchoolId, callerIsSuperAdmin);

  if (patch.slug) {
    const existing = await findSchoolBySlug(patch.slug);
    if (existing && existing.id !== schoolId) {
      throw new SlugTakenError(patch.slug);
    }
  }

  const updated = await updateSchoolRow(schoolId, patch, actorUserId);
  if (!updated) {
    throw new CrossTenantSchoolAccessError();
  }

  await recordAuthAuditEntry({
    action: "school_updated",
    actorUserId,
    schoolId,
    metadata: { fields: Object.keys(patch) },
  });

  return updated;
}

/** Archive (soft delete) — Super Admin only, per requirePermission("school:delete") at the route level, matching "Only Super Admin can create schools" extended to the full lifecycle. */
/**
 * SECURITY FIX (found during Task 2.3): archive/restore previously called
 * the repository directly with no tenant-match check - not currently
 * exploitable for School specifically (school:delete is Super-Admin-only,
 * verified in Task 1.8's seed), but fixed for defense-in-depth and
 * consistency with the same fix applied to Branch below, where the
 * equivalent gap WAS exploitable (branch:delete is granted to
 * school_owner/school_administrator, not Super-Admin-only).
 */
export async function archiveSchool(
  schoolId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolRow> {
  await getOwnedSchoolOrThrow(schoolId, callerSchoolId, callerIsSuperAdmin);
  const school = await setSchoolArchived(schoolId, true, actorUserId);
  if (!school) {
    throw new CrossTenantSchoolAccessError();
  }
  await recordAuthAuditEntry({
    action: "school_archived",
    actorUserId,
    schoolId,
  });
  return school;
}

export async function restoreSchool(
  schoolId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolRow> {
  // getOwnedSchoolOrThrow rejects soft-deleted rows by design (every other
  // caller wants that) - restore is the one legitimate exception, so it
  // checks tenant ownership directly here rather than reusing that helper.
  const existing = await findSchoolById(schoolId);
  if (!existing) {
    throw new CrossTenantSchoolAccessError();
  }
  if (!callerIsSuperAdmin && existing.id !== callerSchoolId) {
    throw new CrossTenantSchoolAccessError();
  }
  const school = await setSchoolArchived(schoolId, false, actorUserId);
  if (!school) {
    throw new CrossTenantSchoolAccessError();
  }
  await recordAuthAuditEntry({
    action: "school_restored",
    actorUserId,
    schoolId,
  });
  return school;
}

export async function setSchoolLogoReference(
  schoolId: string,
  logoFileId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  await getOwnedSchoolOrThrow(schoolId, callerSchoolId, callerIsSuperAdmin);
  await setSchoolLogo(schoolId, logoFileId);
  await recordAuthAuditEntry({
    action: "school_logo_updated",
    actorUserId,
    schoolId,
  });
}
