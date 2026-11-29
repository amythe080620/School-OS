"use client";

import { useState, useEffect } from "react";
import {
  createReportingApiClient,
  type AttendanceReportData,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function AttendanceReportPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <AttendanceReport />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function AttendanceReport() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<AttendanceReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .getAttendanceReport({ fromDate: fromDate || undefined, toDate: toDate || undefined })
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
      <h1 className="page-title">Attendance Report</h1>

      <div className="flex gap-4">
        <div className="flex-1">
          <Label htmlFor="fromDate">From</Label>
          <Input
            id="fromDate"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div className="flex-1">
          <Label htmlFor="toDate">To</Label>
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
      ) : data && data.overall.total > 0 ? (
        <>
          <Card>
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-semibold text-green-700">{data.overall.present}</p>
                <p className="text-xs text-neutral-500">Present</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-red-700">{data.overall.absent}</p>
                <p className="text-xs text-neutral-500">Absent</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-yellow-700">{data.overall.late}</p>
                <p className="text-xs text-neutral-500">Late</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-neutral-700">{data.overall.excused}</p>
                <p className="text-xs text-neutral-500">Excused</p>
              </div>
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">By Date</h2>
            <ul className="divide-y divide-neutral-200">
              {data.byDate.map((d) => (
                <li key={d.date} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-neutral-700">{d.date}</span>
                  <span className="text-neutral-900">
                    {Math.round((d.present / d.total) * 100)}% ({d.present}/{d.total})
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      ) : (
        <EmptyState title="No Attendance data" message="No records match this date range." />
      )}
    </div>
  );
}
