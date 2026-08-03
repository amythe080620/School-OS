import { z } from "zod";

/**
 * School validation schemas (Task 2.1) — single source of truth, shared
 * between apps/api's Route Handlers and admin-portal's forms, per the
 * pattern already established in Task 1.7's auth.ts.
 */

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createSchoolSchema = z.object({
  name: z.string().min(1, "School name is required.").max(200),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters.")
    .max(100)
    .regex(slugPattern, "Slug may only contain lowercase letters, numbers, and hyphens."),
  contactEmail: z.string().email("Enter a valid email address.").optional(),
  contactPhone: z.string().max(30).optional(),
  addressLine1: z.string().max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
});
export type CreateSchoolRequest = z.infer<typeof createSchoolSchema>;

/** Every field optional - a partial update, per 04_API_STANDARDS.md's PATCH semantics. */
export const updateSchoolSchema = createSchoolSchema.partial();
export type UpdateSchoolRequest = z.infer<typeof updateSchoolSchema>;

export const schoolSettingsSchema = z.object({
  timezone: z.string().min(1).max(100).optional(),
  locale: z.string().min(2).max(10).optional(),
  academicYearStartMonth: z.number().int().min(1).max(12).optional(),
  academicYearEndMonth: z.number().int().min(1).max(12).optional(),
  currency: z.string().length(3, "Currency must be a 3-letter ISO 4217 code.").optional(),
  dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]).optional(),
});
export type SchoolSettingsRequest = z.infer<typeof schoolSettingsSchema>;

/** List query params - search/filter/sort/paginate, per 04_API_STANDARDS.md Sections 10/13. */
export const listSchoolsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["trial", "active", "suspended", "cancelled"]).optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListSchoolsQuery = z.infer<typeof listSchoolsQuerySchema>;
