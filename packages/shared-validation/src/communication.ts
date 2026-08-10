import { z } from "zod";

/** Communication validation schemas (Phase 4). */

const ROLE_NAMES = [
  "super_admin",
  "school_owner",
  "school_administrator",
  "branch_head",
  "teacher",
  "non_teaching_staff",
  "student",
  "parent",
] as const;

export const createAnnouncementSchema = z.object({
  branchId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  title: z.string().min(1, "Title is required.").max(200),
  body: z.string().min(1, "Body is required.").max(5000),
  audienceRoles: z.array(z.enum(ROLE_NAMES)).min(1, "At least one audience role is required."),
});
export type CreateAnnouncementRequest = z.infer<typeof createAnnouncementSchema>;

export const updateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(1).max(5000).optional(),
  audienceRoles: z.array(z.enum(ROLE_NAMES)).min(1).optional(),
});
export type UpdateAnnouncementRequest = z.infer<typeof updateAnnouncementSchema>;

export const listAnnouncementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z.coerce.boolean().default(false),
});
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
