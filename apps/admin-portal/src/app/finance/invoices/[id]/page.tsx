"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createFinanceApiClient,
  type InvoiceData,
  type PaymentData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-green-100 text-green-800",
  partially_paid: "bg-yellow-100 text-yellow-800",
  unpaid: "bg-red-100 text-red-800",
  cancelled: "bg-neutral-100 text-neutral-700",
};

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <InvoiceDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function InvoiceDetail({ id }: { id: string }) {
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [invoiceRow, setInvoiceRow] = useState<InvoiceData | null>(null);
  const [payments, setPayments] = useState<PaymentData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([client.getInvoice(id), client.getInvoicePayments(id)])
      .then(([invoiceData, paymentData]) => {
        if (cancelled) return;
        setInvoiceRow(invoiceData);
        setPayments(paymentData);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Invoice.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!invoiceRow) return;
    setIsActing(true);
    try {
      const updated = invoiceRow.isDeleted
        ? await client.restoreInvoice(id)
        : await client.archiveInvoice(id);
      setInvoiceRow(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  if (error && !invoiceRow) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!invoiceRow) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const outstanding = Number(invoiceRow.amount) - totalPaid;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Invoice {invoiceRow.invoiceNumber}</h1>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[invoiceRow.status] ?? ""}`}
        >
          {invoiceRow.status.replace("_", " ")}
        </span>
      </div>

      <Card>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-neutral-500">Amount</dt>
            <dd className="text-sm text-neutral-900">{Number(invoiceRow.amount).toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Due Date</dt>
            <dd className="text-sm text-neutral-900">{invoiceRow.dueDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Paid</dt>
            <dd className="text-sm text-neutral-900">{totalPaid.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Outstanding</dt>
            <dd className="text-sm font-semibold text-neutral-900">{outstanding.toFixed(2)}</dd>
          </div>
        </dl>
      </Card>

      {outstanding > 0 && !invoiceRow.isDeleted && (
        <PermissionGuard permission="payment:create">
          <Link href={`/finance/payments/new?invoiceId=${invoiceRow.id}`}>
            <Button type="button" className="w-auto">
              Record Payment
            </Button>
          </Link>
        </PermissionGuard>
      )}

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Payment History
        </h2>
        {payments.length === 0 ? (
          <p className="text-sm text-neutral-500">No Payments recorded yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm text-neutral-900">
                    {Number(p.amount).toFixed(2)} — {p.paymentMethod.replace("_", " ")}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {p.paymentDate} {p.referenceNumber ? `· Ref: ${p.referenceNumber}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PermissionGuard permission="fee:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {invoiceRow.isDeleted ? "Restore" : "Archive"} Invoice
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={invoiceRow.isDeleted ? "Restore Invoice" : "Archive Invoice"}
        message={
          invoiceRow.isDeleted
            ? "This will make the Invoice active again."
            : "This will soft-delete the Invoice. Its Payment history is preserved."
        }
        confirmLabel={invoiceRow.isDeleted ? "Restore" : "Archive"}
        variant={invoiceRow.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
