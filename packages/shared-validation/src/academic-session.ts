import { z } from "zod";

/** Academic Session validation schemas (Task 2.3), mirroring school.ts/branch.ts's pattern. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export const createAcademicSessionSchema = z
  .object({
    schoolId: z.string().uuid("A School must be selected."),
    name: z.string().min(1, "Session name is required.").max(200),
    code: z
      .string()
      .min(2, "Code must be at least 2 characters.")
      .max(30)
      .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date.",
    path: ["endDate"],
  });
export type CreateAcademicSessionRequest = z.infer<typeof createAcademicSessionSchema>;

/** schoolId excluded - a Session's parent School is fixed at creation, same as Branch. */
export const updateAcademicSessionSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(2).max(30).regex(codePattern).optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type UpdateAcademicSessionRequest = z.infer<typeof updateAcademicSessionSchema>;

export const listAcademicSessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["inactive", "active", "closed"]).optional(),
  schoolId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "startDate", "createdAt"]).default("startDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListAcademicSessionsQuery = z.infer<typeof listAcademicSessionsQuerySchema>;
