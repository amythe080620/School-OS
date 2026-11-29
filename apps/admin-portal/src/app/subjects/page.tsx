"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createSubjectApiClient, type SubjectData, PermissionGuard } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { SearchBox } from "@/components/ui/search-box";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function SubjectListPage() {
  const [client] = useState(() => createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<SubjectData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .listSubjects({
        page,
        pageSize,
        search: search || undefined,
        status: status || undefined,
        type: type || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Subjects.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, page, search, status, type]);

  const columns: DataGridColumn<SubjectData>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <Link href={`/subjects/${row.id}`} className="text-brand-ink font-semibold hover:underline">
          {row.name}
        </Link>
      ),
    },
    { key: "code", header: "Code", render: (row) => row.code },
    {
      key: "type",
      header: "Type",
      render: (row) => (
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">
          {row.type}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            row.isDeleted
              ? "bg-neutral-100 text-neutral-700"
              : row.status === "active"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
          }`}
        >
          {row.isDeleted ? "Archived" : row.status}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <h1 className="page-title">Subjects</h1>
          <PermissionGuard permission="subject:create">
            <Link href="/subjects/new">
              <Button type="button" className="w-auto">
                + New Subject
              </Button>
            </Link>
          </PermissionGuard>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <SearchBox placeholder="Search by name or code…" onSearch={setSearch} />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:w-40">
            <option value="">All types</option>
            <option value="core">Core</option>
            <option value="elective">Elective</option>
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-40">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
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
            emptyTitle="No Subjects yet"
            emptyMessage="Create the first Subject to get started."
            page={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            onPageChange={setPage}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
