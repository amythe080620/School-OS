import {
  findFeeStructureById,
  listFeeStructureItems,
  listFeeStructures as repoListFeeStructures,
  insertFeeStructure,
  insertFeeStructureItems,
  updateFeeStructureRow,
  setFeeStructureArchived,
  findFeeAssignmentById,
  findFeeAssignment,
  listFeeAssignmentsForStudent,
  insertFeeAssignment,
  findInvoiceById,
  findInvoiceByNumber,
  countAllInvoicesForSchool,
  listInvoices as repoListInvoices,
  listInvoicesForStudent,
  insertInvoice,
  updateInvoiceStatus,
  setInvoiceArchived,
  findPaymentByIdempotencyKey,
  sumPaymentsForInvoice,
  listPaymentsForInvoice,
  listPayments as repoListPayments,
  insertPayment,
  type FeeStructureRow,
  type FeeAssignmentRow,
  type InvoiceRow,
  type PaymentRow,
} from "../repositories/finance-repository";
import { findBranchById } from "../../branch/repositories/branch-repository";
import { findAcademicSessionById } from "../../academic-session/repositories/academic-session-repository";
import { findStudentById } from "../../student/repositories/student-repository";
import { recordAuthAuditEntry } from "../../auth/audit";
import { raiseNotificationEvent } from "../../notification/services/notification-service";
import { getDatabaseClient, schema } from "@school-os/database";
import { eq, and, inArray } from "drizzle-orm";
import type {
  CreateFeeStructureRequest,
  UpdateFeeStructureRequest,
  ListFeeStructuresQuery,
  AssignFeeRequest,
  CreateInvoiceRequest,
  ListInvoicesQuery,
  RecordPaymentRequest,
  ListPaymentsQuery,
} from "@school-os/shared-validation";

/**
 * Finance Service (Phase 5). Same Branch-scoped access model as
 * Attendance/Exam/Homework's Services.
 *
 * ROW-LEVEL HISTORY / IMMUTABILITY: Payment has no update or archive
 * function in this Service at all - see schema/finance.ts's docblock.
 * Invoice's core financial fields are set once at creation; only
 * `status` is mutated, and only via recomputeInvoiceStatus's
 * recalculation step below - never as a direct, arbitrary
 * status-setting operation.
 *
 * THE CRITICAL RULE (03_DATABASE_ARCHITECTURE.md Section 7.4, this
 * phase's own Acceptance Criteria): "a Payment cannot exceed an
 * Invoice's outstanding balance." Enforced in recordPayment by summing
 * every existing Payment against the Invoice and rejecting if the new
 * Payment would push the total above the Invoice's amount.
 *
 * IDEMPOTENCY (04_API_STANDARDS.md Section 20): recordPayment is safe
 * to call more than once with the same idempotencyKey - a retry returns
 * the ORIGINAL Payment rather than creating a second one, backed by a
 * DB-level partial unique index on (schoolId, idempotencyKey).
 */

export class BranchNotFoundError extends Error {
  constructor() {
    super("The selected Branch does not exist, or belongs to a different School.");
    this.name = "BranchNotFoundError";
  }
}
export class AcademicSessionNotFoundError extends Error {
  constructor() {
    super("The selected Academic Session does not exist.");
    this.name = "AcademicSessionNotFoundError";
  }
}
export class StudentNotFoundError extends Error {
  constructor() {
    super("The selected Student does not exist, or belongs to a different School.");
    this.name = "StudentNotFoundError";
  }
}
export class FeeStructureNotFoundError extends Error {
  constructor() {
    super("The selected Fee Structure does not exist.");
    this.name = "FeeStructureNotFoundError";
  }
}
export class FeeAssignmentNotFoundError extends Error {
  constructor() {
    super("The selected Fee Assignment does not exist.");
    this.name = "FeeAssignmentNotFoundError";
  }
}
export class DuplicateFeeAssignmentError extends Error {
  constructor() {
    super("This Fee Structure is already assigned to this Student.");
    this.name = "DuplicateFeeAssignmentError";
  }
}
export class InvoiceNotFoundError extends Error {
  constructor() {
    super("The selected Invoice does not exist.");
    this.name = "InvoiceNotFoundError";
  }
}
export class PaymentExceedsOutstandingBalanceError extends Error {
  constructor(outstanding: string) {
    super(`This Payment would exceed the Invoice's outstanding balance of ${outstanding}.`);
    this.name = "PaymentExceedsOutstandingBalanceError";
  }
}
export class FinanceCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this financial record.");
    this.name = "FinanceCrossTenantAccessError";
  }
}

function scoped<T extends { schoolId: string; branchId: string | null }>(
  row: T,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): T {
  if (callerIsSuperAdmin) return row;
  if (callerBranchId) {
    if (row.branchId === callerBranchId) return row;
    throw new FinanceCrossTenantAccessError();
  }
  if (row.schoolId === callerSchoolId) return row;
  throw new FinanceCrossTenantAccessError();
}

// --- Fee Structure ---

export async function createFeeStructure(
  input: CreateFeeStructureRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId && !callerIsSuperAdmin) throw new FinanceCrossTenantAccessError();
  const schoolId = callerSchoolId;
  if (!schoolId) throw new FinanceCrossTenantAccessError();

  const branchId = callerBranchId ?? input.branchId;
  if (input.branchId && callerBranchId && input.branchId !== callerBranchId) {
    throw new BranchNotFoundError();
  }
  if (branchId) {
    const branchRow = await findBranchById(branchId);
    if (!branchRow || branchRow.isDeleted || branchRow.schoolId !== schoolId)
      throw new BranchNotFoundError();
  }

  const academicSessionRow = await findAcademicSessionById(input.academicSessionId);
  if (
    !academicSessionRow ||
    academicSessionRow.isDeleted ||
    academicSessionRow.schoolId !== schoolId
  ) {
    throw new AcademicSessionNotFoundError();
  }

  const structure = await insertFeeStructure({
    schoolId,
    branchId,
    classId: input.classId,
    academicSessionId: input.academicSessionId,
    name: input.name,
    description: input.description,
    createdBy: actorUserId,
  });

  const items = await insertFeeStructureItems(
    input.items.map((item, index) => ({
      feeStructureId: structure.id,
      categoryName: item.categoryName,
      amount: item.amount.toFixed(2),
      displayOrder: index,
    })),
  );

  await recordAuthAuditEntry({
    action: "fee_structure_created",
    actorUserId,
    schoolId,
    metadata: { feeStructureId: structure.id, name: structure.name, itemCount: items.length },
  });

  return { structure, items };
}

export async function getFeeStructureWithItems(
  feeStructureId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const structureRow = await findFeeStructureById(feeStructureId);
  if (!structureRow || structureRow.isDeleted) throw new FeeStructureNotFoundError();
  scoped(structureRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const items = await listFeeStructureItems(feeStructureId);
  return { structure: structureRow, items };
}

export async function listFeeStructuresForCaller(
  query: ListFeeStructuresQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return repoListFeeStructures(query);
  if (callerBranchId) return repoListFeeStructures(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListFeeStructures(query, callerSchoolId);
}

export async function updateFeeStructure(
  feeStructureId: string,
  patch: UpdateFeeStructureRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<FeeStructureRow> {
  const structureRow = await findFeeStructureById(feeStructureId);
  if (!structureRow || structureRow.isDeleted) throw new FeeStructureNotFoundError();
  scoped(structureRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);

  const updated = await updateFeeStructureRow(feeStructureId, patch, actorUserId);
  if (!updated) throw new FeeStructureNotFoundError();
  await recordAuthAuditEntry({
    action: "fee_structure_updated",
    actorUserId,
    schoolId: updated.schoolId,
    metadata: { feeStructureId, fields: Object.keys(patch) },
  });
  return updated;
}

export async function archiveFeeStructure(
  feeStructureId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<FeeStructureRow> {
  const structureRow = await findFeeStructureById(feeStructureId);
  if (!structureRow) throw new FeeStructureNotFoundError();
  scoped(structureRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setFeeStructureArchived(feeStructureId, true, actorUserId);
  if (!archived) throw new FeeStructureNotFoundError();
  await recordAuthAuditEntry({
    action: "fee_structure_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { feeStructureId },
  });
  return archived;
}

export async function restoreFeeStructure(
  feeStructureId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<FeeStructureRow> {
  const structureRow = await findFeeStructureById(feeStructureId);
  if (!structureRow) throw new FeeStructureNotFoundError();
  scoped(structureRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const restored = await setFeeStructureArchived(feeStructureId, false, actorUserId);
  if (!restored) throw new FeeStructureNotFoundError();
  await recordAuthAuditEntry({
    action: "fee_structure_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { feeStructureId },
  });
  return restored;
}

// --- Fee Assignment ---

export async function assignFee(
  input: AssignFeeRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<FeeAssignmentRow> {
  const structureRow = await findFeeStructureById(input.feeStructureId);
  if (!structureRow || structureRow.isDeleted) throw new FeeStructureNotFoundError();
  scoped(structureRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);

  const studentRow = await findStudentById(input.studentId);
  if (!studentRow || studentRow.isDeleted || studentRow.schoolId !== structureRow.schoolId) {
    throw new StudentNotFoundError();
  }
  if (!callerIsSuperAdmin) {
    if (callerBranchId) {
      if (studentRow.branchId !== callerBranchId) throw new FinanceCrossTenantAccessError();
    } else if (studentRow.schoolId !== callerSchoolId) {
      throw new FinanceCrossTenantAccessError();
    }
  }

  const existing = await findFeeAssignment(input.feeStructureId, input.studentId);
  if (existing && !existing.isDeleted) throw new DuplicateFeeAssignmentError();

  const items = await listFeeStructureItems(input.feeStructureId);
  const totalAmount = items.reduce((sum, item) => sum + Number(item.amount), 0).toFixed(2);

  const assignment = await insertFeeAssignment({
    schoolId: structureRow.schoolId,
    branchId: studentRow.branchId,
    feeStructureId: input.feeStructureId,
    studentId: input.studentId,
    academicSessionId: structureRow.academicSessionId,
    totalAmount,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "fee_assigned",
    actorUserId,
    schoolId: assignment.schoolId,
    metadata: { feeAssignmentId: assignment.id, studentId: input.studentId, totalAmount },
  });

  return assignment;
}

export async function getStudentFeeAssignments(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const studentRow = await findStudentById(studentId);
  if (!studentRow || studentRow.isDeleted) throw new StudentNotFoundError();
  scoped(studentRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listFeeAssignmentsForStudent(studentId);
}

// --- Invoice ---

async function generateUniqueInvoiceNumber(schoolId: string): Promise<string> {
  const MAX_ATTEMPTS = 5;
  let attempt = 0;
  while (attempt < MAX_ATTEMPTS) {
    const sequence = (await countAllInvoicesForSchool(schoolId)) + 1 + attempt;
    const candidate = `INV-${String(sequence).padStart(6, "0")}`;
    const existing = await findInvoiceByNumber(schoolId, candidate);
    if (!existing) return candidate;
    attempt += 1;
  }
  throw new Error("Could not generate a unique invoice number after multiple attempts.");
}

export async function createInvoice(
  input: CreateInvoiceRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<InvoiceRow> {
  const assignmentRow = await findFeeAssignmentById(input.feeAssignmentId);
  if (!assignmentRow || assignmentRow.isDeleted) throw new FeeAssignmentNotFoundError();
  scoped(assignmentRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);

  const invoiceNumber = await generateUniqueInvoiceNumber(assignmentRow.schoolId);

  const newInvoice = await insertInvoice({
    schoolId: assignmentRow.schoolId,
    branchId: assignmentRow.branchId,
    feeAssignmentId: input.feeAssignmentId,
    invoiceNumber,
    amount: input.amount.toFixed(2),
    dueDate: input.dueDate,
    createdBy: actorUserId,
  });

  await recordAuthAuditEntry({
    action: "invoice_created",
    actorUserId,
    schoolId: newInvoice.schoolId,
    metadata: { invoiceId: newInvoice.id, invoiceNumber, amount: newInvoice.amount },
  });

  return newInvoice;
}

export async function getInvoice(
  invoiceId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<InvoiceRow> {
  const invoiceRow = await findInvoiceById(invoiceId);
  if (!invoiceRow || invoiceRow.isDeleted) throw new InvoiceNotFoundError();
  return scoped(invoiceRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
}

export async function listInvoicesForCaller(
  query: ListInvoicesQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return repoListInvoices(query);
  if (callerBranchId) return repoListInvoices(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListInvoices(query, callerSchoolId);
}

export async function getStudentInvoices(
  studentId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const studentRow = await findStudentById(studentId);
  if (!studentRow || studentRow.isDeleted) throw new StudentNotFoundError();
  scoped(studentRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listInvoicesForStudent(studentId);
}

export async function archiveInvoice(
  invoiceId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<InvoiceRow> {
  const invoiceRow = await findInvoiceById(invoiceId);
  if (!invoiceRow) throw new InvoiceNotFoundError();
  scoped(invoiceRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const archived = await setInvoiceArchived(invoiceId, true, actorUserId);
  if (!archived) throw new InvoiceNotFoundError();
  await recordAuthAuditEntry({
    action: "invoice_archived",
    actorUserId,
    schoolId: archived.schoolId,
    metadata: { invoiceId },
  });
  return archived;
}

export async function restoreInvoice(
  invoiceId: string,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<InvoiceRow> {
  const invoiceRow = await findInvoiceById(invoiceId);
  if (!invoiceRow) throw new InvoiceNotFoundError();
  scoped(invoiceRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  const restored = await setInvoiceArchived(invoiceId, false, actorUserId);
  if (!restored) throw new InvoiceNotFoundError();
  await recordAuthAuditEntry({
    action: "invoice_restored",
    actorUserId,
    schoolId: restored.schoolId,
    metadata: { invoiceId },
  });
  return restored;
}

// --- Payment ---

async function recomputeInvoiceStatus(invoiceRow: InvoiceRow, actorUserId: string): Promise<void> {
  const totalPaid = Number(await sumPaymentsForInvoice(invoiceRow.id));
  const invoiceAmount = Number(invoiceRow.amount);
  const nextStatus =
    totalPaid <= 0 ? "unpaid" : totalPaid >= invoiceAmount ? "paid" : "partially_paid";
  if (nextStatus !== invoiceRow.status) {
    await updateInvoiceStatus(invoiceRow.id, nextStatus, actorUserId);
  }
}

export async function recordPayment(
  input: RecordPaymentRequest,
  actorUserId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
): Promise<{ payment: PaymentRow; wasAlreadyRecorded: boolean }> {
  const invoiceRow = await findInvoiceById(input.invoiceId);
  if (!invoiceRow || invoiceRow.isDeleted) throw new InvoiceNotFoundError();
  scoped(invoiceRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);

  if (input.idempotencyKey) {
    const existing = await findPaymentByIdempotencyKey(invoiceRow.schoolId, input.idempotencyKey);
    if (existing) {
      return { payment: existing, wasAlreadyRecorded: true };
    }
  }

  const totalPaidSoFar = Number(await sumPaymentsForInvoice(invoiceRow.id));
  const outstanding = Number(invoiceRow.amount) - totalPaidSoFar;
  if (input.amount > outstanding) {
    throw new PaymentExceedsOutstandingBalanceError(outstanding.toFixed(2));
  }

  const newPayment = await insertPayment({
    schoolId: invoiceRow.schoolId,
    branchId: invoiceRow.branchId,
    invoiceId: input.invoiceId,
    amount: input.amount.toFixed(2),
    paymentMethod: input.paymentMethod,
    paymentDate: input.paymentDate,
    referenceNumber: input.referenceNumber,
    notes: input.notes,
    idempotencyKey: input.idempotencyKey,
    createdBy: actorUserId,
  });

  await recomputeInvoiceStatus(invoiceRow, actorUserId);

  await recordAuthAuditEntry({
    action: "payment_recorded",
    actorUserId,
    schoolId: newPayment.schoolId,
    metadata: { paymentId: newPayment.id, invoiceId: input.invoiceId, amount: newPayment.amount },
  });

  const recipientRows = await getDatabaseClient()
    .select({ userId: schema.userAccount.id })
    .from(schema.userAccount)
    .innerJoin(schema.userRole, eq(schema.userRole.userId, schema.userAccount.id))
    .innerJoin(schema.role, eq(schema.role.id, schema.userRole.roleId))
    .where(
      and(
        eq(schema.userAccount.schoolId, invoiceRow.schoolId),
        eq(schema.userAccount.isDeleted, false),
        inArray(schema.role.name, ["school_owner", "school_administrator", "branch_head"]),
      ),
    );
  await raiseNotificationEvent({
    schoolId: invoiceRow.schoolId,
    branchId: invoiceRow.branchId,
    sourceModule: "finance",
    sourceType: "payment",
    sourceId: newPayment.id,
    eventType: "payment.recorded",
    payload: { invoiceNumber: invoiceRow.invoiceNumber, amount: newPayment.amount },
    recipientUserIds: Array.from(new Set(recipientRows.map((r) => r.userId))),
    actorUserId,
  });

  return { payment: newPayment, wasAlreadyRecorded: false };
}

export async function getInvoicePayments(
  invoiceId: string,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  const invoiceRow = await findInvoiceById(invoiceId);
  if (!invoiceRow) throw new InvoiceNotFoundError();
  scoped(invoiceRow, callerSchoolId, callerBranchId, callerIsSuperAdmin);
  return listPaymentsForInvoice(invoiceId);
}

export async function listPaymentsForCaller(
  query: ListPaymentsQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  callerIsSuperAdmin: boolean,
) {
  if (callerIsSuperAdmin) return repoListPayments(query);
  if (callerBranchId) return repoListPayments(query, undefined, callerBranchId);
  if (!callerSchoolId) return { rows: [], total: 0 };
  return repoListPayments(query, callerSchoolId);
}
