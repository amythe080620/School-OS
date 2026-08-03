import { eq } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/**
 * School Settings Repository (Task 2.1). Separate from School Repository -
 * distinct table, distinct 1:1 relationship, matching the same
 * table-per-repository granularity as every other module so far.
 */

export interface SchoolSettingsRow {
  schoolId: string;
  timezone: string;
  locale: string;
  academicYearStartMonth: number;
  academicYearEndMonth: number;
  currency: string;
  dateFormat: string;
}

export async function findSchoolSettings(schoolId: string): Promise<SchoolSettingsRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({
      schoolId: schema.schoolSettings.schoolId,
      timezone: schema.schoolSettings.timezone,
      locale: schema.schoolSettings.locale,
      academicYearStartMonth: schema.schoolSettings.academicYearStartMonth,
      academicYearEndMonth: schema.schoolSettings.academicYearEndMonth,
      currency: schema.schoolSettings.currency,
      dateFormat: schema.schoolSettings.dateFormat,
    })
    .from(schema.schoolSettings)
    .where(eq(schema.schoolSettings.schoolId, schoolId))
    .limit(1);
  return row ?? null;
}

/** Creates the settings row at School-creation time - every School has exactly one (03_DATABASE_ARCHITECTURE.md Section 3.2's 1:1 relationship), never optional. */
export async function insertDefaultSchoolSettings(schoolId: string): Promise<void> {
  const db = getDatabaseClient();
  await db.insert(schema.schoolSettings).values({ schoolId }).onConflictDoNothing({
    target: schema.schoolSettings.schoolId,
  });
}

export interface UpdateSchoolSettingsInput {
  timezone?: string | undefined;
  locale?: string | undefined;
  academicYearStartMonth?: number | undefined;
  academicYearEndMonth?: number | undefined;
  currency?: string | undefined;
  dateFormat?: string | undefined;
}

export async function updateSchoolSettings(
  schoolId: string,
  patch: UpdateSchoolSettingsInput,
  updatedBy: string,
): Promise<void> {
  const db = getDatabaseClient();
  await db
    .update(schema.schoolSettings)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.schoolSettings.schoolId, schoolId));
}
