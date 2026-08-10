import { z } from "zod";

/** Fee & Finance validation schemas (Phase 5). */

const moneyAmount = z.coerce.number().positive("Amount must be greater than zero.").max(10_000_000);

export const feeStructureItemInputSchema = z.object({
  categoryName: z.string().min(1, "Category name is required.").max(150),
  amount: moneyAmount,
});

export const createFeeStructureSchema = z.object({
  branchId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  academicSessionId: z.string().uuid("An Academic Session must be selected."),
  name: z.string().min(1, "Name is required.").max(200),
  description: z.string().max(2000).optional(),
  items: z.array(feeStructureItemInputSchema).min(1, "At least one fee category is required."),
});
export type CreateFeeStructureRequest = z.infer<typeof createFeeStructureSchema>;

export const updateFeeStructureSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
});
export type UpdateFeeStructureRequest = z.infer<typeof updateFeeStructureSchema>;

export const listFeeStructuresQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
  academicSessionId: z.string().uuid().optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListFeeStructuresQuery = z.infer<typeof listFeeStructuresQuerySchema>;

export const assignFeeSchema = z.object({
  feeStructureId: z.string().uuid("A Fee Structure must be selected."),
  studentId: z.string().uuid("A Student must be selected."),
});
export type AssignFeeRequest = z.infer<typeof assignFeeSchema>;

export const createInvoiceSchema = z.object({
  feeAssignmentId: z.string().uuid("A Fee Assignment must be selected."),
  amount: moneyAmount,
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
});
export type CreateInvoiceRequest = z.infer<typeof createInvoiceSchema>;

export const listInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  status: z.enum(["unpaid", "partially_paid", "paid", "cancelled"]).optional(),
  includeArchived: z.coerce.boolean().default(false),
  sortBy: z.enum(["dueDate", "createdAt"]).default("dueDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid("An Invoice must be selected."),
  amount: moneyAmount,
  paymentMethod: z.enum(["cash", "card", "bank_transfer", "upi", "cheque", "online", "other"]),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD."),
  referenceNumber: z.string().max(150).optional(),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().max(200).optional(),
});
export type RecordPaymentRequest = z.infer<typeof recordPaymentSchema>;

export const listPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  branchId: z.string().uuid().optional(),
  invoiceId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  sortBy: z.enum(["paymentDate", "createdAt"]).default("paymentDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
