"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  createReportingApiClient,
  createBranchApiClient,
  type DashboardSummary,
  type BranchData,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function ReportsDashboardPage() {
  return (
    <RequirePermissionPage permission="report:read">
      <DashboardLayout>
        <ManagementDashboard />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const REPORT_LINKS = [
  { href: "/reports/students", label: "Student Report" },
  { href: "/reports/attendance", label: "Attendance Report" },
  { href: "/reports/academic", label: "Academic Report" },
  { href: "/reports/fee", label: "Fee & Finance Report" },
  { href: "/reports/teachers", label: "Teacher Report" },
];

function ManagementDashboard() {
  const [client] = useState(() => createReportingApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [branchId, setBranchId] = useState("");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    branchClient.listBranches({ pageSize: 100 }).then((res) => {
      if (!cancelled) setBranches(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [branchClient]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setIsLoading(true);
    });
    client
      .getDashboard(branchId || undefined)
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load dashboard.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, branchId]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Dashboard</h1>
        {branches.length > 0 && (
          <Select
            aria-label="Branch filter"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-48"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        )}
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
        <SkeletonStack count={4} />
      ) : summary ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <MetricCard label="Students" value={summary.studentCount} />
          <MetricCard label="Teachers" value={summary.teacherCount} />
          <MetricCard
            label="Attendance today"
            value={summary.attendanceToday.rate !== null ? `${summary.attendanceToday.rate}%` : "—"}
            sub={`${summary.attendanceToday.present}/${summary.attendanceToday.total}`}
          />
          <MetricCard label="Total invoiced" value={Number(summary.totalInvoiced).toFixed(2)} />
          <MetricCard label="Total collected" value={Number(summary.totalCollected).toFixed(2)} />
          <MetricCard label="Outstanding invoices" value={summary.outstandingInvoiceCount} />
        </div>
      ) : null}

      <Card>
        <h2 className="mb-3 text-base font-bold tracking-tight text-neutral-900">Reports</h2>
        <ul className="divide-y divide-neutral-200">
          {REPORT_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block min-h-11 py-2 text-sm text-blue-700 underline"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <Card>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-neutral-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-neutral-400">{sub}</p>}
    </Card>
  );
}
