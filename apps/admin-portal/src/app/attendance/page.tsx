"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  createAttendanceApiClient,
  type AttendanceSessionData,
  PermissionGuard,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";

export default function AttendanceListPage() {
  const [client] = useState(() => createAttendanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<AttendanceSessionData[]>([]);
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
      .listSessions({ page, pageSize, sortBy: "attendanceDate", sortOrder: "desc" })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Attendance sessions.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page]);

  const columns: DataGridColumn<AttendanceSessionData>[] = [
    {
      key: "attendanceDate",
      header: "Date",
      render: (row) => (
        <Link
          href={`/attendance/${row.id}`}
          className="text-brand-ink font-semibold hover:underline"
        >
          {row.attendanceDate}
        </Link>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            row.isDeleted ? "bg-neutral-100 text-neutral-700" : "bg-green-100 text-green-800"
          }`}
        >
          {row.isDeleted ? "Archived" : "Taken"}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Attendance</h1>
          <PermissionGuard permission="attendance:create">
            <Link href="/attendance/mark">
              <Button type="button" className="w-auto">
                + Mark Attendance
              </Button>
            </Link>
          </PermissionGuard>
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
            emptyTitle="No Attendance taken yet"
            emptyMessage="Mark the first Attendance session to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
