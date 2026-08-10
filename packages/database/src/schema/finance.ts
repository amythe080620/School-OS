import {
  pgTable,
  uuid,
  text,
  date,
  timestamp,
  numeric,
  integer,
  boolean,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { school, branch } from "./platform";
import { academicSession } from "./academic-session";
import { schoolClass } from "./class";
import { student } from "./student";

/**
 * Fee & Finance (Phase 5). Locked entities
 * (03_DATABASE_ARCHITECTURE.md Section 3.6, "Cluster E"): Fee Structure,
 * Fee Assignment (Student-level), Invoice, Payment, Payment Method
 * Record.
 *
 * ROW-LEVEL HISTORY (Section 2.8, cited in this phase's Acceptance
 * Criteria): "financial records must never be silently overwritten."
 * Payment is therefore IMMUTABLE after creation - no update or delete
 * endpoint exists for it anywhere in this module. A mis-recorded
 * Payment is corrected by recording a new, clearly-labeled reversing
 * Payment, never by editing the original row. Invoice's core financial
 * fields (amount, invoiceNumber) are likewise immutable once created;
 * only its `status` column is a legitimate DERIVED field (recomputed
 * transactionally as Payments are recorded).
 *
 * "Payment Method Record" is modeled as an enum column directly on
 * Payment rather than a separate manageable catalog table - no feature
 * in this phase's approved scope asks for a payment-method CRUD screen.
 */

export const feeStructure = pgTable(
  "fee_structure",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id").references(() => branch.id, { onDelete: "set null" }),
    classId: uuid("class_id").references(() => schoolClass.id, { onDelete: "set null" }),
    academicSessionId: uuid("academic_session_id")
      .notNull()
      .references(() => academicSession.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    description: text("description"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("fee_structure_school_id_idx").on(table.schoolId),
    index("fee_structure_branch_id_idx").on(table.branchId),
  ],
).enableRLS();

export const feeStructureItem = pgTable(
  "fee_structure_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    feeStructureId: uuid("fee_structure_id")
      .notNull()
      .references(() => feeStructure.id, { onDelete: "cascade" }),
    categoryName: text("category_name").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    displayOrder: integer("display_order").notNull().default(0),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("fee_structure_item_fee_structure_id_idx").on(table.feeStructureId)],
).enableRLS();

export const feeAssignment = pgTable(
  "fee_assignment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "restrict" }),
    feeStructureId: uuid("fee_structure_id")
      .notNull()
      .references(() => feeStructure.id, { onDelete: "restrict" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => student.id, { onDelete: "restrict" }),
    academicSessionId: uuid("academic_session_id")
      .notNull()
      .references(() => academicSession.id, { onDelete: "restrict" }),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("fee_assignment_school_id_idx").on(table.schoolId),
    index("fee_assignment_branch_id_idx").on(table.branchId),
    index("fee_assignment_student_id_idx").on(table.studentId),
    unique("fee_assignment_structure_student_unique").on(table.feeStructureId, table.studentId),
  ],
).enableRLS();

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "unpaid",
  "partially_paid",
  "paid",
  "cancelled",
]);

export const invoice = pgTable(
  "invoice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "restrict" }),
    feeAssignmentId: uuid("fee_assignment_id")
      .notNull()
      .references(() => feeAssignment.id, { onDelete: "restrict" }),
    invoiceNumber: text("invoice_number").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    dueDate: date("due_date").notNull(),
    status: invoiceStatusEnum("status").notNull().default("unpaid"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
    isDeleted: boolean("is_deleted").notNull().default(false),
  },
  (table) => [
    index("invoice_school_id_idx").on(table.schoolId),
    index("invoice_branch_id_idx").on(table.branchId),
    index("invoice_fee_assignment_id_idx").on(table.feeAssignmentId),
    unique("invoice_school_invoice_number_unique").on(table.schoolId, table.invoiceNumber),
  ],
).enableRLS();

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "card",
  "bank_transfer",
  "upi",
  "cheque",
  "online",
  "other",
]);

export const payment = pgTable(
  "payment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => school.id, { onDelete: "restrict" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branch.id, { onDelete: "restrict" }),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoice.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    paymentDate: date("payment_date").notNull(),
    referenceNumber: text("reference_number"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("payment_school_id_idx").on(table.schoolId),
    index("payment_branch_id_idx").on(table.branchId),
    index("payment_invoice_id_idx").on(table.invoiceId),
  ],
).enableRLS();
