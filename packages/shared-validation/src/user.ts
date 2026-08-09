import { z } from "zod";

/** User validation schemas (Task 2.10 MVP). */

export const inviteUserSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  fullName: z.string().min(1, "Full name is required.").max(200),
  branchId: z.string().uuid().optional(),
});
export type InviteUserRequest = z.infer<typeof inviteUserSchema>;

export const updateUserSchema = z.object({
  fullName: z.string().min(1).max(200).optional(),
  branchId: z.string().uuid().nullable().optional(),
});
export type UpdateUserRequest = z.infer<typeof updateUserSchema>;

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  branchId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["fullName", "createdAt"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListUsersQueryRequest = z.infer<typeof listUsersQuerySchema>;

export const assignRoleSchema = z.object({
  roleName: z.string().min(1, "A role must be selected."),
});
export type AssignRoleRequest = z.infer<typeof assignRoleSchema>;
