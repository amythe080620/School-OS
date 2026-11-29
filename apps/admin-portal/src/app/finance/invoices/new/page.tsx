"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createFinanceApiClient,
  createStudentApiClient,
  RequirePermissionPage,
  type StudentData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createInvoiceSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateInvoicePage() {
  return (
    <RequirePermissionPage permission="fee:create">
      <DashboardLayout>
        <CreateInvoiceForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateInvoiceForm() {
  const router = useRouter();
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [studentQuery, setStudentQuery] = useState("");
  const [studentResults, setStudentResults] = useState<StudentData[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentData | null>(null);
  const [assignments, setAssignments] = useState<
    Array<{ id: string; totalAmount: string; feeStructureId: string }>
  >([]);

  const [feeAssignmentId, setFeeAssignmentId] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleStudentSearch() {
    if (!studentQuery.trim()) return;
    try {
      const res = await studentClient.listStudents({ search: studentQuery, pageSize: 10 });
      setStudentResults(res.items);
    } catch {
      setStudentResults([]);
    }
  }

  async function selectStudent(student: StudentData) {
    setSelectedStudent(student);
    setStudentResults([]);
    try {
      const rows = await client.getStudentFeeAssignments(student.id);
      setAssignments(rows);
    } catch {
      setAssignments([]);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createInvoiceSchema.safeParse({ feeAssignmentId, amount, dueDate });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const newInvoice = await client.createInvoice(parsed.data);
      router.push(`/finance/invoices/${newInvoice.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Invoice.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Invoice</h1>
      <Card>
        <Form onSubmit={handleSubmit}>
          {formError && (
            <p
              role="alert"
              className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-3 text-sm"
            >
              {formError}
            </p>
          )}

          <FormField>
            <Label htmlFor="studentQuery">Find Student</Label>
            <div className="flex gap-2">
              <Input
                id="studentQuery"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Name or admission number"
              />
              <Button
                type="button"
                variant="secondary"
                className="w-auto"
                onClick={() => void handleStudentSearch()}
              >
                Search
              </Button>
            </div>
            {studentResults.length > 0 && (
              <ul className="mt-2 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
                {studentResults.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => void selectStudent(s)}
                      className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-neutral-50"
                    >
                      {s.firstName} {s.lastName} ({s.admissionNumber})
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selectedStudent && (
              <p className="mt-2 text-sm text-neutral-600">
                Selected: {selectedStudent.firstName} {selectedStudent.lastName}
              </p>
            )}
          </FormField>

          {selectedStudent && (
            <FormField>
              <Label htmlFor="feeAssignmentId">Fee Assignment</Label>
              <Select
                id="feeAssignmentId"
                value={feeAssignmentId}
                onChange={(e) => {
                  setFeeAssignmentId(e.target.value);
                  const assignment = assignments.find((a) => a.id === e.target.value);
                  if (assignment) setAmount(assignment.totalAmount);
                }}
                required
              >
                <option value="">Select a Fee Assignment…</option>
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    Assignment {a.id.slice(0, 8)} — {a.totalAmount}
                  </option>
                ))}
              </Select>
              {assignments.length === 0 && (
                <p className="mt-1 text-xs text-neutral-500">
                  This Student has no Fee Assignments yet.
                </p>
              )}
              <FieldError id="feeAssignmentId-error" message={fieldErrors.feeAssignmentId} />
            </FormField>
          )}

          <FormField>
            <Label htmlFor="amount">Invoice Amount</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <FieldError id="amount-error" message={fieldErrors.amount} />
          </FormField>
          <FormField>
            <Label htmlFor="dueDate">Due Date</Label>
            <Input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <FieldError id="dueDate-error" message={fieldErrors.dueDate} />
          </FormField>

          <Button type="submit" isLoading={isSubmitting} disabled={!feeAssignmentId}>
            Create Invoice
          </Button>
        </Form>
      </Card>
    </div>
  );
}
