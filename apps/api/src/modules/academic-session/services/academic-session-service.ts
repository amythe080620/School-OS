import {
  findAcademicSessionById,
  findAcademicSessionByCode,
  listAcademicSessions as repoListSessions,
  insertAcademicSession,
  updateAcademicSessionRow,
  setAcademicSessionArchived,
  activateSessionTransactionally,
  setAcademicSessionStatusRow,
  type AcademicSessionRow,
} from "../repositories/academic-session-repository";
import { findSchoolById } from "../../school/repositories/school-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import type {
  CreateAcademicSessionRequest,
  UpdateAcademicSessionRequest,
  ListAcademicSessionsQuery,
} from "@school-os/shared-validation";

/**
 * Academic Session Service (Task 2.3).
 *
 * Tenant-match model: School-scoped only (unlike Branch's 3-tier model) -
 * Academic Session is School-owned, not Branch-owned
 * (03_DATABASE_ARCHITECTURE.md Section 3.5). Super Admin: any Session.
 * Non-Super-Admin: only Sessions within their own School.
 *
 * Business rules (Task 2.3, all enforced here):
 * - "Only one Academic Session can be ACTIVE for a School" - the database
 *   partial unique index (migrate.ts) is the actual guarantee;
 *   activateSessionTransactionally (repository) is the atomic
 *   deactivate-then-activate operation this Service calls.
 * - "Closed sessions become read-only" - updateAcademicSession refuses to
 *   modify a session whose status is 'closed'.
 * - "Archive is only allowed for inactive sessions" - implemented
 *   LITERALLY: archiveAcademicSession requires status === 'inactive'
 *   exactly, meaning a 'closed' session cannot currently be archived
 *   under this reading. A real workflow gap, flagged in the task report
 *   for the Owner to confirm or amend rather than silently widened.
 *
 * SECURITY NOTE: restoreAcademicSession checks tenant ownership directly
 * (not via getAccessibleSessionOrThrow, which rejects soft-deleted rows
 * by design) - this fixes, from the start, the exact cross-tenant
 * archive/restore gap found and corrected in School and Branch's Services
 * during this same task.
 */

export class SchoolNotFoundError extends Error {
  constructor() {
    super("The selected School does not exist.");
    this.name = "SchoolNotFoundError";
  }
}

export class SessionCodeTakenError extends Error {
  constructor(code: string) {
    super(`The code "${code}" is already in use within this School.`);
    this.name = "SessionCodeTakenError";
  }
}

export class CrossTenantSessionAccessError extends Error {
  constructor() {
    super("You do not have access to this Academic Session.");
    this.name = "CrossTenantSessionAccessError";
  }
}

export class SessionClosedError extends Error {
  constructor() {
    super("This Academic Session is closed and cannot be modified.");
    this.name = "SessionClosedError";
  }
}

export class SessionNotInactiveError extends Error {
  constructor() {
    super("Only an inactive Academic Session can be archived.");
    this.name = "SessionNotInactiveError";
  }
}

async function getAccessibleSessionOrThrow(
  sessionId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  const row = await findAcademicSessionById(sessionId);
  if (!row || row.isDeleted) {
    throw new CrossTenantSessionAccessError();
  }
  if (!callerIsSuperAdmin && row.schoolId !== callerSchoolId) {
    throw new CrossTenantSessionAccessError();
  }
  return row;
}

export async function createAcademicSession(
  input: CreateAcademicSessionRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  if (!callerIsSuperAdmin && input.schoolId !== callerSchoolId) {
    throw new CrossTenantSessionAccessError();
  }

  const school = await findSchoolById(input.schoolId);
  if (!school || school.isDeleted) {
    throw new SchoolNotFoundError();
  }

  const existing = await findAcademicSessionByCode(input.schoolId, input.code);
  if (existing) {
    throw new SessionCodeTakenError(input.code);
  }

  const session = await insertAcademicSession({ ...input, createdBy: actorUserId });

  await recordAuthAuditEntry({
    action: "academic_session_created",
    actorUserId,
    schoolId: session.schoolId,
    metadata: { sessionId: session.id, name: session.name, code: session.code },
  });

  return session;
}

export async function getAcademicSession(
  sessionId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  return getAccessibleSessionOrThrow(sessionId, callerSchoolId, callerIsSuperAdmin);
}

export async function listAcademicSessionsForCaller(
  query: ListAcademicSessionsQuery,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) {
    return repoListSessions(query);
  }
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListSessions(query, callerSchoolId);
}

export async function updateAcademicSession(
  sessionId: string,
  patch: UpdateAcademicSessionRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  const row = await getAccessibleSessionOrThrow(sessionId, callerSchoolId, callerIsSuperAdmin);

  if (row.status === "closed") {
    throw new SessionClosedError();
  }

  if (patch.code) {
    const existing = await findAcademicSessionByCode(row.schoolId, patch.code);
    if (existing && existing.id !== sessionId) {
      throw new SessionCodeTakenError(patch.code);
    }
  }

  const updated = await updateAcademicSessionRow(sessionId, patch, actorUserId);
  if (!updated) throw new CrossTenantSessionAccessError();

  await recordAuthAuditEntry({
    action: "academic_session_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { sessionId, fields: Object.keys(patch) },
  });

  return updated;
}

export async function activateAcademicSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  const row = await getAccessibleSessionOrThrow(sessionId, callerSchoolId, callerIsSuperAdmin);

  if (row.status === "closed") {
    throw new SessionClosedError();
  }

  const activated = await activateSessionTransactionally(row.schoolId, sessionId, actorUserId);

  await recordAuthAuditEntry({
    action: "academic_session_activated",
    actorUserId,
    schoolId: activated.schoolId,
    metadata: { sessionId },
  });

  return activated;
}

export async function closeAcademicSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  await getAccessibleSessionOrThrow(sessionId, callerSchoolId, callerIsSuperAdmin);

  const closed = await setAcademicSessionStatusRow(sessionId, "closed", actorUserId);
  if (!closed) throw new CrossTenantSessionAccessError();

  await recordAuthAuditEntry({
    action: "academic_session_closed",
    actorUserId,
    schoolId: closed.schoolId,
    metadata: { sessionId },
  });

  return closed;
}

export async function archiveAcademicSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  const row = await getAccessibleSessionOrThrow(sessionId, callerSchoolId, callerIsSuperAdmin);

  if (row.status !== "inactive") {
    throw new SessionNotInactiveError();
  }

  const archived = await setAcademicSessionArchived(sessionId, true, actorUserId);
  if (!archived) throw new CrossTenantSessionAccessError();

  await recordAuthAuditEntry({
    action: "academic_session_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { sessionId },
  });

  return archived;
}

export async function restoreAcademicSession(
  sessionId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<AcademicSessionRow> {
  const existing = await findAcademicSessionById(sessionId);
  if (!existing) throw new CrossTenantSessionAccessError();
  if (!callerIsSuperAdmin && existing.schoolId !== callerSchoolId) {
    throw new CrossTenantSessionAccessError();
  }

  const restored = await setAcademicSessionArchived(sessionId, false, actorUserId);
  if (!restored) throw new CrossTenantSessionAccessError();

  await recordAuthAuditEntry({
    action: "academic_session_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { sessionId },
  });

  return restored;
}
