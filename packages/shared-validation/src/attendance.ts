import { z } from "zod";

/** Attendance validation schemas (Phase 3, Task 3.1). */

export const markAttendanceEntrySchema = z.object({
  studentId: z.string().uuid(),
  status: z.enum(["present", "absent", "late", "excused"]),
  remarks: z.string().max(500).optional(),
});

export const markAttendanceSchema = z.object({
  sectionId: z.string().uuid("A Section must be selected."),
  subjectId: z.string().uuid("A Subject must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  teacherId: z.string().uuid().optional(),
  attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  entries: z
    .array(markAttendanceEntrySchema)
    .min(1, "At least one Student's attendance is required."),
});
export type MarkAttendanceRequest = z.infer<typeof markAttendanceSchema>;

export const updateAttendanceEntrySchema = z.object({
  status: z.enum(["present", "absent", "late", "excused"]).optional(),
  remarks: z.string().max(500).optional(),
});
export type UpdateAttendanceEntryRequest = z.infer<typeof updateAttendanceEntrySchema>;

export const listAttendanceSessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sectionId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  fromDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  toDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["attendanceDate", "createdAt"]).default("attendanceDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListAttendanceSessionsQuery = z.infer<typeof listAttendanceSessionsQuerySchema>;

export const studentAttendanceSummaryQuerySchema = z.object({
  studentId: z.string().uuid(),
  fromDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  toDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type StudentAttendanceSummaryQuery = z.infer<typeof studentAttendanceSummaryQuerySchema>;
