import { z } from "zod";

/** Reporting & Analytics validation schemas (Phase 6). */

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");

export const dashboardSummaryQuerySchema = z.object({
  branchId: z.string().uuid().optional(),
});
export type DashboardSummaryQuery = z.infer<typeof dashboardSummaryQuerySchema>;

export const studentReportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
});
export type StudentReportQuery = z.infer<typeof studentReportQuerySchema>;

export const attendanceReportQuerySchema = z.object({
  branchId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  fromDate: dateStr.optional(),
  toDate: dateStr.optional(),
});
export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;

export const academicReportQuerySchema = z.object({
  branchId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
});
export type AcademicReportQuery = z.infer<typeof academicReportQuerySchema>;

export const feeReportQuerySchema = z.object({
  branchId: z.string().uuid().optional(),
  fromDate: dateStr.optional(),
  toDate: dateStr.optional(),
});
export type FeeReportQuery = z.infer<typeof feeReportQuerySchema>;

export const teacherReportQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
});
export type TeacherReportQuery = z.infer<typeof teacherReportQuerySchema>;

export const createSavedReportSchema = z.object({
  reportType: z.enum(["student", "attendance", "academic", "fee", "teacher"]),
  name: z.string().min(1, "Name is required.").max(200),
  filters: z.record(z.string(), z.unknown()).default({}),
});
export type CreateSavedReportRequest = z.infer<typeof createSavedReportSchema>;

export const createDashboardConfigSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  widgetConfig: z.record(z.string(), z.unknown()).default({}),
});
export type CreateDashboardConfigRequest = z.infer<typeof createDashboardConfigSchema>;
