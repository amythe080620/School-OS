import { z } from "zod";

/** Class validation schemas (Task 2.4), mirroring branch.ts's pattern. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export const createClassSchema = z.object({
  branchId: z.string().uuid("A Branch must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  name: z.string().min(1, "Class name is required.").max(200),
  code: z
    .string()
    .min(1, "Code is required.")
    .max(30)
    .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
  displayOrder: z.coerce.number().int().min(0).default(0),
  capacity: z.coerce.number().int().min(1).optional(),
});
export type CreateClassRequest = z.infer<typeof createClassSchema>;

/** branchId/academicSessionId excluded - fixed at creation, same as Branch's schoolId immutability. */
export const updateClassSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(1).max(30).regex(codePattern).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});
export type UpdateClassRequest = z.infer<typeof updateClassSchema>;

export const listClassesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  branchId: z.string().uuid().optional(),
  academicSessionId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "displayOrder", "createdAt"]).default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListClassesQuery = z.infer<typeof listClassesQuerySchema>;
