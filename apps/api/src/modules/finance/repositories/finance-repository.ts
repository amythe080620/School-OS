import { eq, and, desc, asc, sql as sqlOp, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";
import type {
  ListFeeStructuresQuery,
  ListInvoicesQuery,
  ListPaymentsQuery,
} from "@school-os/shared-validation";

/** Finance Repository (Phase 5) - data access only, mirrors exam-repository.ts's structure. */

export interface FeeStructureRow {
  id: string;
  schoolId: string;
  branchId: string | null;
  classId: string | null;
  academicSessionId: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export interface FeeStructureItemRow {
  id: string;
  feeStructureId: string;
  categoryName: string;
  amount: string;
  displayOrder: number;
}

export interface FeeAssignmentRow {
  id: string;
  schoolId: string;
  branchId: string;
  feeStructureId: string;
  studentId: string;
  academicSessionId: string;
  totalAmount: string;
  createdAt: Date;
  isDeleted: boolean;
}

export interface InvoiceRow {
  id: string;
  schoolId: string;
  branchId: string;
  feeAssignmentId: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  status: "unpaid" | "partially_paid" | "paid" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

export interface PaymentRow {
  id: string;
  schoolId: string;
  branchId: string;
  invoiceId: string;
  amount: string;
  paymentMethod: "cash" | "card" | "bank_transfer" | "upi" | "cheque" | "online" | "other";
  paymentDate: string;
  referenceNumber: string | null;
  notes: string | null;
  idempotencyKey: string | null;
  createdAt: Date;
}

// --- Fee Structure ---

export async function findFeeStructureById(id: string): Promise<FeeStructureRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.feeStructure)
    .where(eq(schema.feeStructure.id, id))
    .limit(1);
  return row ?? null;
}

export async function listFeeStructureItems(
  feeStructureId: string,
): Promise<FeeStructureItemRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.feeStructureItem)
    .where(eq(schema.feeStructureItem.feeStructureId, feeStructureId))
    .orderBy(asc(schema.feeStructureItem.displayOrder));
}

export interface ListResult<T> {
  rows: T[];
  total: number;
}

export async function listFeeStructures(
  query: ListFeeStructuresQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListResult<FeeStructureRow>> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.feeStructure.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.feeStructure.schoolId, restrictToSchoolId));
  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.feeStructure.branchId, effectiveBranchId));
  if (query.academicSessionId)
    conditions.push(eq(schema.feeStructure.academicSessionId, query.academicSessionId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "name" ? schema.feeStructure.name : schema.feeStructure.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.feeStructure)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.feeStructure)
      .where(whereClause),
  ]);
  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertFeeStructure(input: {
  schoolId: string;
  branchId?: string | undefined;
  classId?: string | undefined;
  academicSessionId: string;
  name: string;
  description?: string | undefined;
  createdBy: string;
}): Promise<FeeStructureRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.feeStructure)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create fee structure - no row returned.");
  return row;
}

export async function insertFeeStructureItems(
  items: Array<{
    feeStructureId: string;
    categoryName: string;
    amount: string;
    displayOrder: number;
  }>,
): Promise<FeeStructureItemRow[]> {
  if (items.length === 0) return [];
  const db = getDatabaseClient();
  return db.insert(schema.feeStructureItem).values(items).returning();
}

export async function updateFeeStructureRow(
  id: string,
  patch: { name?: string | undefined; description?: string | undefined },
  updatedBy: string,
): Promise<FeeStructureRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.feeStructure)
    .set({ ...patch, updatedBy, updatedAt: new Date() })
    .where(eq(schema.feeStructure.id, id))
    .returning();
  return row ?? null;
}

export async function setFeeStructureArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<FeeStructureRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.feeStructure)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.feeStructure.id, id))
    .returning();
  return row ?? null;
}

// --- Fee Assignment ---

export async function findFeeAssignmentById(id: string): Promise<FeeAssignmentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.feeAssignment)
    .where(eq(schema.feeAssignment.id, id))
    .limit(1);
  return row ?? null;
}

export async function findFeeAssignment(
  feeStructureId: string,
  studentId: string,
): Promise<FeeAssignmentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.feeAssignment)
    .where(
      and(
        eq(schema.feeAssignment.feeStructureId, feeStructureId),
        eq(schema.feeAssignment.studentId, studentId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function listFeeAssignmentsForStudent(studentId: string): Promise<FeeAssignmentRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.feeAssignment)
    .where(
      and(eq(schema.feeAssignment.studentId, studentId), eq(schema.feeAssignment.isDeleted, false)),
    );
}

export async function insertFeeAssignment(input: {
  schoolId: string;
  branchId: string;
  feeStructureId: string;
  studentId: string;
  academicSessionId: string;
  totalAmount: string;
  createdBy: string;
}): Promise<FeeAssignmentRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.feeAssignment)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create fee assignment - no row returned.");
  return row;
}

// --- Invoice ---

export async function findInvoiceById(id: string): Promise<InvoiceRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.invoice).where(eq(schema.invoice.id, id)).limit(1);
  return row ?? null;
}

export async function findInvoiceByNumber(
  schoolId: string,
  invoiceNumber: string,
): Promise<InvoiceRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.invoice)
    .where(
      and(eq(schema.invoice.schoolId, schoolId), eq(schema.invoice.invoiceNumber, invoiceNumber)),
    )
    .limit(1);
  return row ?? null;
}

export async function countAllInvoicesForSchool(schoolId: string): Promise<number> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({ count: sqlOp<number>`count(*)::int` })
    .from(schema.invoice)
    .where(eq(schema.invoice.schoolId, schoolId));
  return row?.count ?? 0;
}

export async function listInvoices(
  query: ListInvoicesQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListResult<InvoiceRow>> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [];
  if (!query.includeArchived) conditions.push(eq(schema.invoice.isDeleted, false));
  if (restrictToSchoolId) conditions.push(eq(schema.invoice.schoolId, restrictToSchoolId));
  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.invoice.branchId, effectiveBranchId));
  if (query.status) conditions.push(eq(schema.invoice.status, query.status));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn = query.sortBy === "dueDate" ? schema.invoice.dueDate : schema.invoice.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.invoice)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.invoice)
      .where(whereClause),
  ]);
  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function listInvoicesForStudent(studentId: string): Promise<InvoiceRow[]> {
  const db = getDatabaseClient();
  return db
    .select({
      id: schema.invoice.id,
      schoolId: schema.invoice.schoolId,
      branchId: schema.invoice.branchId,
      feeAssignmentId: schema.invoice.feeAssignmentId,
      invoiceNumber: schema.invoice.invoiceNumber,
      amount: schema.invoice.amount,
      dueDate: schema.invoice.dueDate,
      status: schema.invoice.status,
      createdAt: schema.invoice.createdAt,
      updatedAt: schema.invoice.updatedAt,
      isDeleted: schema.invoice.isDeleted,
    })
    .from(schema.invoice)
    .innerJoin(schema.feeAssignment, eq(schema.feeAssignment.id, schema.invoice.feeAssignmentId))
    .where(and(eq(schema.feeAssignment.studentId, studentId), eq(schema.invoice.isDeleted, false)));
}

export async function insertInvoice(input: {
  schoolId: string;
  branchId: string;
  feeAssignmentId: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  createdBy: string;
}): Promise<InvoiceRow> {
  const db = getDatabaseClient();
  const [row] = await db
    .insert(schema.invoice)
    .values({ ...input, updatedBy: input.createdBy })
    .returning();
  if (!row) throw new Error("Failed to create invoice - no row returned.");
  return row;
}

export async function updateInvoiceStatus(
  id: string,
  status: "unpaid" | "partially_paid" | "paid" | "cancelled",
  updatedBy: string,
): Promise<InvoiceRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.invoice)
    .set({ status, updatedBy, updatedAt: new Date() })
    .where(eq(schema.invoice.id, id))
    .returning();
  return row ?? null;
}

export async function setInvoiceArchived(
  id: string,
  isDeleted: boolean,
  updatedBy: string,
): Promise<InvoiceRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.invoice)
    .set({ isDeleted, updatedBy, updatedAt: new Date() })
    .where(eq(schema.invoice.id, id))
    .returning();
  return row ?? null;
}

// --- Payment (insert + read only - immutable, no update/delete) ---

export async function findPaymentByIdempotencyKey(
  schoolId: string,
  idempotencyKey: string,
): Promise<PaymentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.payment)
    .where(
      and(eq(schema.payment.schoolId, schoolId), eq(schema.payment.idempotencyKey, idempotencyKey)),
    )
    .limit(1);
  return row ?? null;
}

export async function sumPaymentsForInvoice(invoiceId: string): Promise<string> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({ total: sqlOp<string>`COALESCE(SUM(${schema.payment.amount}), 0)::text` })
    .from(schema.payment)
    .where(eq(schema.payment.invoiceId, invoiceId));
  return row?.total ?? "0";
}

export async function listPaymentsForInvoice(invoiceId: string): Promise<PaymentRow[]> {
  const db = getDatabaseClient();
  return db
    .select()
    .from(schema.payment)
    .where(eq(schema.payment.invoiceId, invoiceId))
    .orderBy(desc(schema.payment.createdAt));
}

export async function listPayments(
  query: ListPaymentsQuery,
  restrictToSchoolId?: string,
  restrictToBranchId?: string,
): Promise<ListResult<PaymentRow>> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [];
  if (restrictToSchoolId) conditions.push(eq(schema.payment.schoolId, restrictToSchoolId));
  const effectiveBranchId = restrictToBranchId ?? query.branchId;
  if (effectiveBranchId) conditions.push(eq(schema.payment.branchId, effectiveBranchId));
  if (query.invoiceId) conditions.push(eq(schema.payment.invoiceId, query.invoiceId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const sortColumn =
    query.sortBy === "paymentDate" ? schema.payment.paymentDate : schema.payment.createdAt;
  const orderFn = query.sortOrder === "asc" ? asc : desc;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(schema.payment)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.payment)
      .where(whereClause),
  ]);
  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function insertPayment(input: {
  schoolId: string;
  branchId: string;
  invoiceId: string;
  amount: string;
  paymentMethod: "cash" | "card" | "bank_transfer" | "upi" | "cheque" | "online" | "other";
  paymentDate: string;
  referenceNumber?: string | undefined;
  notes?: string | undefined;
  idempotencyKey?: string | undefined;
  createdBy: string;
}): Promise<PaymentRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.payment).values(input).returning();
  if (!row) throw new Error("Failed to record payment - no row returned.");
  return row;
}

export async function findPaymentById(id: string): Promise<PaymentRow | null> {
  const db = getDatabaseClient();
  const [row] = await db.select().from(schema.payment).where(eq(schema.payment.id, id)).limit(1);
  return row ?? null;
}
