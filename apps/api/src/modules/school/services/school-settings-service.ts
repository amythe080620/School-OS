import { findSchoolById } from "../repositories/school-repository";
import {
  findSchoolSettings,
  updateSchoolSettings,
  type SchoolSettingsRow,
} from "../repositories/school-settings-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import { CrossTenantSchoolAccessError } from "./school-service";
import type { SchoolSettingsRequest } from "@school-os/shared-validation";

/**
 * School Settings Service (Task 2.1) — same tenant-match discipline as
 * School Service, kept as a sibling file rather than merged into it: the
 * task explicitly lists "School Settings Service" as its own deliverable,
 * and the two have genuinely different data (identity/profile vs.
 * operational configuration), matching the same table-level separation
 * already established in schema/platform.ts since Task 1.6.
 */

async function assertOwnsSchool(
  schoolId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  const school = await findSchoolById(schoolId);
  if (!school || school.isDeleted) {
    throw new CrossTenantSchoolAccessError();
  }
  if (!callerIsSuperAdmin && school.id !== callerSchoolId) {
    throw new CrossTenantSchoolAccessError();
  }
}

export async function getSchoolSettings(
  schoolId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<SchoolSettingsRow> {
  await assertOwnsSchool(schoolId, callerSchoolId, callerIsSuperAdmin);
  const settings = await findSchoolSettings(schoolId);
  if (!settings) {
    // Every School has exactly one settings row, created at School-creation
    // time (school-service.ts's createSchool) - reaching this means data
    // integrity was violated somewhere, not a normal "not found" case.
    throw new Error(`School ${schoolId} has no settings row - data integrity violation.`);
  }
  return settings;
}

export async function updateSchoolSettingsForCaller(
  schoolId: string,
  patch: SchoolSettingsRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<void> {
  await assertOwnsSchool(schoolId, callerSchoolId, callerIsSuperAdmin);
  await updateSchoolSettings(schoolId, patch, actorUserId);
  await recordAuthAuditEntry({
    action: "school_settings_updated",
    actorUserId,
    schoolId,
    metadata: { fields: Object.keys(patch) },
  });
}
