"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  createAttendanceApiClient,
  createStudentApiClient,
  type AttendanceSessionData,
  type AttendanceRecordData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const STATUS_OPTIONS: Array<{ value: "present" | "absent" | "late" | "excused"; label: string }> = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "late", label: "Late" },
  { value: "excused", label: "Excused" },
];

export default function AttendanceSessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <AttendanceSessionDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function AttendanceSessionDetail({ id }: { id: string }) {
  const [client] = useState(() => createAttendanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [session, setSession] = useState<AttendanceSessionData | null>(null);
  const [records, setRecords] = useState<AttendanceRecordData[]>([]);
  const [studentNames, setStudentNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getSession(id)
      .then(async (result) => {
        if (cancelled) return;
        setSession(result.session);
        setRecords(result.records);
        const names: Record<string, string> = {};
        await Promise.all(
          result.records.map(async (r) => {
            try {
              const s = await studentClient.getStudent(r.studentId);
              names[r.studentId] = `${s.firstName} ${s.lastName} (${s.admissionNumber})`;
            } catch {
              names[r.studentId] = r.studentId;
            }
          }),
        );
        if (!cancelled) setStudentNames(names);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Could not load Attendance session.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, studentClient, id]);

  useEffect(() => load(), [load]);

  async function handleRecordStatusChange(
    recordId: string,
    status: "present" | "absent" | "late" | "excused",
  ) {
    setSavingId(recordId);
    try {
      const updated = await client.updateRecord(recordId, { status });
      setRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update record.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleArchiveToggle() {
    if (!session) return;
    setIsActing(true);
    try {
      const updated = session.isDeleted
        ? await client.restoreSession(id)
        : await client.archiveSession(id);
      setSession(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  const presentCount = records.filter((r) => r.status === "present").length;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Attendance — {session.attendanceDate}</h1>
      </div>

      <Card>
        <p className="text-sm text-neutral-600">
          {presentCount} of {records.length} Students present.{" "}
          {session.isDeleted ? "This session is archived." : ""}
        </p>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Students</h2>
        <ul className="divide-y divide-neutral-200">
          {records.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm text-neutral-900">
                {studentNames[r.studentId] ?? r.studentId}
              </span>
              <div className="flex gap-1">
                {STATUS_OPTIONS.map((opt) => (
                  <PermissionGuard key={opt.value} permission="attendance:update">
                    <button
                      type="button"
                      disabled={savingId === r.id}
                      onClick={() => void handleRecordStatusChange(r.id, opt.value)}
                      className={`min-h-11 rounded-lg px-3 text-xs font-medium disabled:opacity-50 ${
                        r.status === opt.value
                          ? opt.value === "present"
                            ? "bg-green-600 text-white"
                            : opt.value === "absent"
                              ? "bg-red-600 text-white"
                              : "bg-brand text-white"
                          : "border border-neutral-300 text-neutral-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  </PermissionGuard>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <PermissionGuard permission="attendance:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {session.isDeleted ? "Restore Session" : "Archive Session"}
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={session.isDeleted ? "Restore Attendance Session" : "Archive Attendance Session"}
        message={
          session.isDeleted
            ? "This will make the session active again."
            : "This will soft-delete the attendance session. It can be restored later."
        }
        confirmLabel={session.isDeleted ? "Restore" : "Archive"}
        variant={session.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
