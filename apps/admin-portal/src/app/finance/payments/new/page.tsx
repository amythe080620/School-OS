"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createFinanceApiClient,
  RequirePermissionPage,
  type InvoiceData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { recordPaymentSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function RecordPaymentPage() {
  return (
    <RequirePermissionPage permission="payment:create">
      <DashboardLayout>
        <RecordPaymentForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function RecordPaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const [invoiceId, setInvoiceId] = useState(searchParams.get("invoiceId") ?? "");
  const [invoiceRow, setInvoiceRow] = useState<InvoiceData | null>(null);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!invoiceId) return;
    let cancelled = false;
    client
      .getInvoice(invoiceId)
      .then((row) => {
        if (!cancelled) setInvoiceRow(row);
      })
      .catch(() => {
        if (!cancelled) setInvoiceRow(null);
      });
    return () => {
      cancelled = true;
    };
  }, [client, invoiceId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = recordPaymentSchema.safeParse({
      invoiceId,
      amount,
      paymentMethod,
      paymentDate,
      referenceNumber: referenceNumber || undefined,
      notes: notes || undefined,
      idempotencyKey,
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const result = await client.recordPayment(parsed.data);
      setSuccess(true);
      setTimeout(() => router.push(`/finance/invoices/${result.payment.invoiceId}`), 800);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not record Payment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Record Payment</h1>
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
          {success && (
            <p
              role="status"
              className="border-success/25 bg-success-soft text-success rounded-xl border p-3 text-sm"
            >
              Payment recorded successfully.
            </p>
          )}

          <FormField>
            <Label htmlFor="invoiceId">Invoice ID</Label>
            <Input
              id="invoiceId"
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
            />
            <FieldError id="invoiceId-error" message={fieldErrors.invoiceId} />
          </FormField>

          {invoiceRow && (
            <div className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-700">
              Invoice {invoiceRow.invoiceNumber} — Amount {Number(invoiceRow.amount).toFixed(2)} —
              Status {invoiceRow.status.replace("_", " ")}
            </div>
          )}

          <FormField>
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <FieldError id="amount-error" message={fieldErrors.amount} />
          </FormField>
          <FormField>
            <Label htmlFor="paymentMethod">Payment Method</Label>
            <Select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="cheque">Cheque</option>
              <option value="online">Online</option>
              <option value="other">Other</option>
            </Select>
          </FormField>
          <FormField>
            <Label htmlFor="paymentDate">Payment Date</Label>
            <Input
              id="paymentDate"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </FormField>
          <FormField>
            <Label htmlFor="referenceNumber">Reference Number (optional)</Label>
            <Input
              id="referenceNumber"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Transaction ID, cheque number, etc."
            />
          </FormField>
          <FormField>
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>

          <Button type="submit" isLoading={isSubmitting} disabled={!invoiceId || success}>
            Record Payment
          </Button>
        </Form>
      </Card>
    </div>
  );
}
