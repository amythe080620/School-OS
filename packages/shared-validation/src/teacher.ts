import { z } from "zod";

/** Teacher validation schemas (Task 2.7), mirroring class.ts/subject.ts's pattern. */

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

const teacherFieldsSchema = {
  branchId: z.string().uuid("A Branch must be selected."),
  teacherCode: z
    .string()
    .min(1, "Teacher code is required.")
    .max(30)
    .regex(codePattern, "Code may only contain uppercase letters, numbers, and hyphens."),
  employeeId: z.string().min(1, "Employee ID is required.").max(50),
  fullName: z.string().min(1, "Full name is required.").max(200),
  gender: z.enum(["male", "female", "other"]).optional(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
    .optional(),
  mobileNumber: z.string().max(30).optional(),
  email: z.string().email("Enter a valid email address.").optional(),
  addressLine1: z.string().max(200).optional(),
  addressLine2: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),
  qualification: z.string().max(200).optional(),
  experienceYears: z.coerce.number().int().min(0).max(80).optional(),
  joiningDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
    .optional(),
  designation: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
};

export const createTeacherSchema = z.object(teacherFieldsSchema);
export type CreateTeacherRequest = z.infer<typeof createTeacherSchema>;

/** branchId excluded - fixed at creation, same as Class/Section's immutable parent assignment. */
export const updateTeacherSchema = z.object(teacherFieldsSchema).omit({ branchId: true }).partial();
export type UpdateTeacherRequest = z.infer<typeof updateTeacherSchema>;

export const listTeachersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  branchId: z.string().uuid().optional(),
  department: z.string().max(100).optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["fullName", "joiningDate", "createdAt"]).default("fullName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});
export type ListTeachersQuery = z.infer<typeof listTeachersQuerySchema>;

/** Subject mapping (Task 2.7 "Subject Mapping" — a Teacher may teach multiple Subjects, per Academic Session). */
export const addTeacherSubjectSchema = z.object({
  subjectId: z.string().uuid("A Subject must be selected."),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
});
export type AddTeacherSubjectRequest = z.infer<typeof addTeacherSubjectSchema>;
