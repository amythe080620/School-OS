"use client";

import { useState, useEffect } from "react";
import {
  createReportingApiClient,
  type FeeReportData,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function FeeReportPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <FeeReport />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function FeeReport() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<FeeReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .getFeeReport({ fromDate: fromDate || undefined, toDate: toDate || undefined })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load report.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, fromDate, toDate]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Fee & Finance Report</h1>

      <div className="flex gap-4">
        <div className="flex-1">
          <Label htmlFor="fromDate">Payments from</Label>
          <Input
            id="fromDate"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div className="flex-1">
          <Label htmlFor="toDate">Payments to</Label>
          <Input
            id="toDate"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <SkeletonStack count={3} />
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <p className="text-xs text-neutral-500">Total Invoiced</p>
              <p className="mt-1 text-2xl font-semibold text-neutral-900">
                {Number(data.invoiceSummary.totalInvoiced).toFixed(2)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-neutral-500">Total Collected</p>
              <p className="mt-1 text-2xl font-semibold text-neutral-900">
                {Number(data.paymentSummary.totalCollected).toFixed(2)}
              </p>
            </Card>
          </div>
          <Card>
            <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">
              Invoice Status
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xl font-semibold text-green-700">
                  {data.invoiceSummary.paidCount}
                </p>
                <p className="text-xs text-neutral-500">Paid</p>
              </div>
              <div>
                <p className="text-xl font-semibold text-yellow-700">
                  {data.invoiceSummary.partialCount}
                </p>
                <p className="text-xs text-neutral-500">Partial</p>
              </div>
              <div>
                <p className="text-xl font-semibold text-red-700">
                  {data.invoiceSummary.unpaidCount}
                </p>
                <p className="text-xs text-neutral-500">Unpaid</p>
              </div>
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">
              Collections by Method
            </h2>
            {data.byMethod.length === 0 ? (
              <p className="text-sm text-neutral-500">No Payments recorded in this range.</p>
            ) : (
              <ul className="divide-y divide-neutral-200">
                {data.byMethod.map((m) => (
                  <li key={m.method} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-neutral-700">{m.method.replace("_", " ")}</span>
                    <span className="text-neutral-900">{Number(m.total).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
