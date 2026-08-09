import { z } from "zod";

/** Student validation schemas (Task 2.8), mirroring teacher.ts's pattern. */

const studentFieldsSchema = {
  branchId: z.string().uuid("A Branch must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  classId: z.string().uuid("A Class must be selected."),
  sectionId: z.string().uuid("A Section must be selected."),
  rollNumber: z.string().max(30).optional(),
  firstName: z.string().min(1, "First name is required.").max(100),
  lastName: z.string().min(1, "Last name is required.").max(100),
  gender: z.enum(["male", "female", "other"]).optional(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
    .optional(),
  bloodGroup: z.string().max(10).optional(),
  nationalId: z.string().max(50).optional(),
  mobileNumber: z.string().max(30).optional(),
  email: z.string().email("Enter a valid email address.").optional(),
  addressLine1: z.string().max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  guardianName: z.string().max(200).optional(),
  guardianRelation: z.string().max(50).optional(),
  guardianMobile: z.string().max(30).optional(),
  guardianEmail: z.string().email("Enter a valid email address.").optional(),
};

export const createStudentSchema = z.object(studentFieldsSchema);
export type CreateStudentRequest = z.infer<typeof createStudentSchema>;

/** branchId/academicSessionId/classId/sectionId excluded - fixed at admission (reassignment is a future "Transfer/Promote Student" concern, out of this task's scope). */
export const updateStudentSchema = z
  .object(studentFieldsSchema)
  .omit({ branchId: true, academicSessionId: true, classId: true, sectionId: true })
  .partial();
export type UpdateStudentRequest = z.infer<typeof updateStudentSchema>;

export const listStudentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  branchId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  academicSessionId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["firstName", "admissionNumber", "createdAt"]).default("firstName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
