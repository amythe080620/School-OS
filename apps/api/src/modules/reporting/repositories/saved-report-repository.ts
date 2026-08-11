import { eq, and } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/** Saved Report / Dashboard Config Repository (Phase 6) - simple CRUD for the two locked owned entities. */

export interface SavedReportRow {
  id: string;
  schoolId: string;
  userId: string;
  reportType: string;
  name: string;
  filters: Record<string, unknown>;
  createdAt: Date;
  isDeleted: boolean;
}

export interface DashboardConfigRow {
  id: string;
  schoolId: string;
  userId: string;
  name: string;
  widgetConfig: Record<string, unknown>;
  createdAt: Date;
  isDeleted: boolean;
}

export async function listSavedReportsForUser(
  schoolId: string,
  userId: string,
): Promise<SavedReportRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.savedReportDefinition)
    .where(
      and(
        eq(schema.savedReportDefinition.schoolId, schoolId),
        eq(schema.savedReportDefinition.userId, userId),
        eq(schema.savedReportDefinition.isDeleted, false),
      ),
    );
}

export async function insertSavedReport(input: {
  schoolId: string;
  userId: string;
  reportType: string;
  name: string;
  filters: Record<string, unknown>;
}): Promise<SavedReportRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.savedReportDefinition).values(input).returning();
  if (!row) throw new Error("Failed to save report definition - no row returned.");
  return row;
}

export async function listDashboardConfigsForUser(
  schoolId: string,
  userId: string,
): Promise<DashboardConfigRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.dashboardConfiguration)
    .where(
      and(
        eq(schema.dashboardConfiguration.schoolId, schoolId),
        eq(schema.dashboardConfiguration.userId, userId),
        eq(schema.dashboardConfiguration.isDeleted, false),
      ),
    );
}

export async function insertDashboardConfig(input: {
  schoolId: string;
  userId: string;
  name: string;
  widgetConfig: Record<string, unknown>;
}): Promise<DashboardConfigRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.dashboardConfiguration).values(input).returning();
  if (!row) throw new Error("Failed to save dashboard configuration - no row returned.");
  return row;
}
