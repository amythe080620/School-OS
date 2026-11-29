"use client";

import { useState, useEffect } from "react";
import {
  createReportingApiClient,
  type TeacherReportRow,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";

export default function TeacherReportPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <TeacherReport />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function TeacherReport() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<TeacherReportRow[]>([]);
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
      .getTeacherReport({ page, pageSize })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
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
  }, [client, page]);

  const columns: DataGridColumn<TeacherReportRow>[] = [
    { key: "fullName", header: "Teacher", render: (row) => row.fullName },
    {
      key: "attendance",
      header: "Attendance Sessions Marked",
      render: (row) => String(row.attendanceSessionsMarked),
    },
    { key: "homework", header: "Homework Assigned", render: (row) => String(row.homeworkAssigned) },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Teacher Report</h1>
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
          emptyTitle="No Teachers found"
          emptyMessage="No Teacher records exist yet."
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
