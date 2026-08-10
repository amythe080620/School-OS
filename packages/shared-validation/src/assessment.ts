import { z } from "zod";

/** Assessment & Grading validation schemas (Phase 3, Task 3.2). */

export const createExamSchema = z.object({
  sectionId: z.string().uuid("A Section must be selected."),
  subjectId: z.string().uuid("A Subject must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  name: z.string().min(1, "Exam name is required.").max(200),
  examType: z.enum(["unit_test", "mid_term", "final", "quiz", "other"]).default("unit_test"),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  maxMarks: z.coerce.number().int().min(1).max(1000),
  passingMarks: z.coerce.number().int().min(0).max(1000).optional(),
});
export type CreateExamRequest = z.infer<typeof createExamSchema>;

export const updateExamSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  examType: z.enum(["unit_test", "mid_term", "final", "quiz", "other"]).optional(),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  maxMarks: z.coerce.number().int().min(1).max(1000).optional(),
  passingMarks: z.coerce.number().int().min(0).max(1000).optional(),
});
export type UpdateExamRequest = z.infer<typeof updateExamSchema>;

export const listExamsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sectionId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["examDate", "createdAt"]).default("examDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListExamsQuery = z.infer<typeof listExamsQuerySchema>;

export const recordExamResultEntrySchema = z.object({
  studentId: z.string().uuid(),
  marksObtained: z.coerce.number().int().min(0).max(1000).optional(),
  remarks: z.string().max(500).optional(),
});
export const recordExamResultsSchema = z.object({
  entries: z
    .array(recordExamResultEntrySchema)
    .min(1, "At least one Student's result is required."),
});
export type RecordExamResultsRequest = z.infer<typeof recordExamResultsSchema>;

export const createHomeworkSchema = z.object({
  sectionId: z.string().uuid("A Section must be selected."),
  subjectId: z.string().uuid("A Subject must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  teacherId: z.string().uuid().optional(),
  title: z.string().min(1, "Title is required.").max(200),
  description: z.string().max(2000).optional(),
  assignedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
});
export type CreateHomeworkRequest = z.infer<typeof createHomeworkSchema>;

export const updateHomeworkSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type UpdateHomeworkRequest = z.infer<typeof updateHomeworkSchema>;

export const listHomeworkQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sectionId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  branchId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["dueDate", "createdAt"]).default("dueDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListHomeworkQuery = z.infer<typeof listHomeworkQuerySchema>;

export const updateHomeworkSubmissionSchema = z.object({
  status: z.enum(["pending", "submitted", "late", "graded"]).optional(),
  marksObtained: z.coerce.number().int().min(0).max(1000).optional(),
  feedback: z.string().max(1000).optional(),
});
export type UpdateHomeworkSubmissionRequest = z.infer<typeof updateHomeworkSubmissionSchema>;
