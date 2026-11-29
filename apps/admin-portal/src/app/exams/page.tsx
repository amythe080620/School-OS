"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createExamApiClient, type ExamData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";

export default function ExamListPage() {
  const [client] = useState(() => createExamApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<ExamData[]>([]);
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
      .listExams({ page, pageSize, sortBy: "examDate", sortOrder: "desc" })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Exams.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page]);

  const columns: DataGridColumn<ExamData>[] = [
    {
      key: "name",
      header: "Exam",
      render: (row) => (
        <Link href={`/exams/${row.id}`} className="text-brand-ink font-semibold hover:underline">
          {row.name}
        </Link>
      ),
    },
    { key: "examDate", header: "Date", render: (row) => row.examDate },
    { key: "examType", header: "Type", render: (row) => row.examType.replace("_", " ") },
    { key: "maxMarks", header: "Max Marks", render: (row) => String(row.maxMarks) },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Exams</h1>
          <PermissionGuard permission="exam:create">
            <Link href="/exams/new">
              <Button type="button" className="w-auto">
                + New Exam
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
            emptyTitle="No Exams yet"
            emptyMessage="Create the first Exam to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
