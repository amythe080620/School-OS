import { z } from "zod";

/** Subject validation schemas (Task 2.6), mirroring class.ts/section.ts's pattern. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export const createSubjectSchema = z.object({
  name: z.string().min(1, "Subject name is required.").max(200),
  code: z
    .string()
    .min(1, "Code is required.")
    .max(30)
    .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
  type: z.enum(["core", "elective"]).default("core"),
  displayOrder: z.coerce.number().int().min(0).default(0),
});
export type CreateSubjectRequest = z.infer<typeof createSubjectSchema>;

export const updateSubjectSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(1).max(30).regex(codePattern).optional(),
  type: z.enum(["core", "elective"]).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});
export type UpdateSubjectRequest = z.infer<typeof updateSubjectSchema>;

export const listSubjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  type: z.enum(["core", "elective"]).optional(),
  branchId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "displayOrder", "createdAt"]).default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListSubjectsQuery = z.infer<typeof listSubjectsQuerySchema>;

/** Availability mapping (Task 2.6 "Branch Mapping" / "Academic Session Mapping"). */
export const addSubjectAvailabilitySchema = z.object({
  branchId: z.string().uuid("A Branch must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
});
export type AddSubjectAvailabilityRequest = z.infer<typeof addSubjectAvailabilitySchema>;
