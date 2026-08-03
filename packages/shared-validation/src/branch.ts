import { z } from "zod";

/** Branch validation schemas (Task 2.2), mirroring school.ts's pattern exactly. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createBranchSchema = z.object({
  schoolId: z.string().uuid("A School must be selected."),
  name: z.string().min(1, "Branch name is required.").max(200),
  code: z
    .string()
    .min(2, "Code must be at least 2 characters.")
    .max(30)
    .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
  contactEmail: z.string().email("Enter a valid email address.").optional(),
  contactPhone: z.string().max(30).optional(),
  addressLine1: z.string().max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  timezone: z.string().max(100).optional(),
  workingHoursStart: z.string().regex(timePattern, "Use HH:MM (24-hour).").optional(),
  workingHoursEnd: z.string().regex(timePattern, "Use HH:MM (24-hour).").optional(),
});
export type CreateBranchRequest = z.infer<typeof createBranchSchema>;

/** schoolId is intentionally excluded from update - a Branch's parent School is fixed at creation, never reassigned (03_DATABASE_ARCHITECTURE.md Section 1.4's fixed two-level ownership model). */
export const updateBranchSchema = createBranchSchema.omit({ schoolId: true }).partial();
export type UpdateBranchRequest = z.infer<typeof updateBranchSchema>;

export const listBranchesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  schoolId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListBranchesQuery = z.infer<typeof listBranchesQuerySchema>;
