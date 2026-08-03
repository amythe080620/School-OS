import { z } from "zod";

/** Section validation schemas (Task 2.5), mirroring class.ts's pattern. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export const createSectionSchema = z.object({
  classId: z.string().uuid("A Class must be selected."),
  name: z.string().min(1, "Section name is required.").max(200),
  code: z
    .string()
    .min(1, "Code is required.")
    .max(30)
    .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
  displayOrder: z.coerce.number().int().min(0).default(0),
  capacity: z.coerce.number().int().min(1).optional(),
});
export type CreateSectionRequest = z.infer<typeof createSectionSchema>;

/** classId excluded - fixed at creation, same as Class's branchId/academicSessionId immutability. */
export const updateSectionSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(1).max(30).regex(codePattern).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});
export type UpdateSectionRequest = z.infer<typeof updateSectionSchema>;

export const listSectionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  branchId: z.string().uuid().optional(),
  academicSessionId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "displayOrder", "createdAt"]).default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListSectionsQuery = z.infer<typeof listSectionsQuerySchema>;
