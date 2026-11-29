"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createFinanceApiClient, type InvoiceData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-green-100 text-green-800",
  partially_paid: "bg-yellow-100 text-yellow-800",
  unpaid: "bg-red-100 text-red-800",
  cancelled: "bg-neutral-100 text-neutral-700",
};

export default function InvoiceListPage() {
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<InvoiceData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .listInvoices({ page, pageSize })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Invoices.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page]);

  const columns: DataGridColumn<InvoiceData>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice #",
      render: (row) => (
        <Link
          href={`/finance/invoices/${row.id}`}
          className="text-brand-ink font-semibold hover:underline"
        >
          {row.invoiceNumber}
        </Link>
      ),
    },
    { key: "amount", header: "Amount", render: (row) => Number(row.amount).toFixed(2) },
    { key: "dueDate", header: "Due", render: (row) => row.dueDate },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[row.status] ?? ""}`}
        >
          {row.status.replace("_", " ")}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Invoices</h1>
          <div className="flex gap-2">
            <PermissionGuard permission="payment:create">
              <Link href="/finance/payments/new">
                <Button type="button" variant="secondary" className="w-auto">
                  Record Payment
                </Button>
              </Link>
            </PermissionGuard>
            <PermissionGuard permission="fee:create">
              <Link href="/finance/invoices/new">
                <Button type="button" className="w-auto">
                  + New Invoice
                </Button>
              </Link>
            </PermissionGuard>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
          >
            {error}
          </p>
        ) : (
          <DataGrid
            columns={columns}
            rows={items}
            rowKey={(row) => row.id}
            isLoading={isLoading}
            emptyTitle="No Invoices yet"
            emptyMessage="Create the first Invoice to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
