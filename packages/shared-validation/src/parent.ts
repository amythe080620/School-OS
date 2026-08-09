import { z } from "zod";

/** Parent validation schemas (Task 2.9), mirroring teacher.ts's pattern. */

const parentFieldsSchema = {
  fullName: z.string().min(1, "Full name is required.").max(200),
  mobileNumber: z.string().max(30).optional(),
  alternateMobileNumber: z.string().max(30).optional(),
  email: z.string().email("Enter a valid email address.").optional(),
  addressLine1: z.string().max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  occupation: z.string().max(150).optional(),
};

export const createParentSchema = z.object(parentFieldsSchema);
export type CreateParentRequest = z.infer<typeof createParentSchema>;

export const updateParentSchema = z.object(parentFieldsSchema).partial();
export type UpdateParentRequest = z.infer<typeof updateParentSchema>;

export const listParentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  branchId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["fullName", "createdAt"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListParentsQuery = z.infer<typeof listParentsQuerySchema>;

/** Student-Guardian Relationship (Task 2.9's "Student Mapping"). */
export const addStudentGuardianRelationshipSchema = z.object({
  studentId: z.string().uuid("A Student must be selected."),
  relationship: z.string().max(50).optional(),
  isEmergencyContact: z.coerce.boolean().default(false),
});
export type AddStudentGuardianRelationshipRequest = z.infer<
  typeof addStudentGuardianRelationshipSchema
>;
