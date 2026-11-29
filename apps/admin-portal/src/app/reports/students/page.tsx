"use client";

import { useState, useEffect } from "react";
import {
  createReportingApiClient,
  type StudentReportRow,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Input } from "@/components/ui/input";

export default function StudentReportPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <StudentReport />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function StudentReport() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<StudentReportRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    const timeout = setTimeout(() => {
      client
        .getStudentReport({ page, pageSize, search: search || undefined })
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
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [client, page, search]);

  const columns: DataGridColumn<StudentReportRow>[] = [
    {
      key: "name",
      header: "Student",
      render: (row) => `${row.firstName} ${row.lastName} (${row.admissionNumber})`,
    },
    {
      key: "attendance",
      header: "Attendance",
      render: (row) =>
        row.attendanceTotalCount > 0
          ? `${Math.round((row.attendancePresentCount / row.attendanceTotalCount) * 100)}% (${row.attendancePresentCount}/${row.attendanceTotalCount})`
          : "No records",
    },
    {
      key: "examAvg",
      header: "Exam Avg",
      render: (row) =>
        row.examAverageMarks !== null ? Number(row.examAverageMarks).toFixed(1) : "—",
    },
    {
      key: "outstanding",
      header: "Outstanding Fees",
      render: (row) => Number(row.outstandingFeeAmount).toFixed(2),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Student Report</h1>
      <Input
        aria-label="Search Students"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        placeholder="Search by name or admission number…"
      />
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
          emptyTitle="No Students found"
          emptyMessage="Try a different search."
          page={page}
          totalPages={Math.max(1, Math.ceil(total / pageSize))}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
