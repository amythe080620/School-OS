"use client";

import { useState, useEffect } from "react";
import {
  createReportingApiClient,
  type AcademicReportData,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function AcademicReportPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <AcademicReport />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function AcademicReport() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [data, setData] = useState<AcademicReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    client
      .getAcademicReport()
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
  }, [client]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Academic Report</h1>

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
          <Card>
            <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">Exams</h2>
            {data.exams.length === 0 ? (
              <EmptyState title="No Exams found" message="No Exams have been recorded yet." />
            ) : (
              <ul className="divide-y divide-neutral-200">
                {data.exams.map((e) => (
                  <li key={e.examId} className="py-3">
                    <p className="text-sm font-medium text-neutral-900">{e.examName}</p>
                    <p className="text-xs text-neutral-500">
                      Avg {Number(e.avgMarks).toFixed(1)}/{e.maxMarks} · {e.passCount}/
                      {e.resultCount} passed
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">Homework</h2>
            <p className="text-sm text-neutral-700">
              {data.homework.submittedCount} of {data.homework.totalAssigned} submitted (
              {data.homework.totalAssigned > 0
                ? Math.round((data.homework.submittedCount / data.homework.totalAssigned) * 100)
                : 0}
              %)
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}
