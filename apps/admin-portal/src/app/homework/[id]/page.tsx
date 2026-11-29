"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  createHomeworkApiClient,
  createStudentApiClient,
  type HomeworkData,
  type HomeworkSubmissionData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const STATUS_OPTIONS: Array<{ value: "pending" | "submitted" | "late" | "graded"; label: string }> =
  [
    { value: "pending", label: "Pending" },
    { value: "submitted", label: "Submitted" },
    { value: "late", label: "Late" },
    { value: "graded", label: "Graded" },
  ];

export default function HomeworkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <HomeworkDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function HomeworkDetail({ id }: { id: string }) {
  const [client] = useState(() => createHomeworkApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [homeworkRow, setHomeworkRow] = useState<HomeworkData | null>(null);
  const [submissions, setSubmissions] = useState<HomeworkSubmissionData[]>([]);
  const [studentNames, setStudentNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([client.getHomework(id), client.getSubmissions(id)])
      .then(async ([homeworkData, submissionData]) => {
        if (cancelled) return;
        setHomeworkRow(homeworkData);
        setSubmissions(submissionData);
        const names: Record<string, string> = {};
        await Promise.all(
          submissionData.map(async (s) => {
            try {
              const student = await studentClient.getStudent(s.studentId);
              names[s.studentId] = `${student.firstName} ${student.lastName}`;
            } catch {
              names[s.studentId] = s.studentId;
            }
          }),
        );
        if (!cancelled) setStudentNames(names);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Homework.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, studentClient, id]);

  useEffect(() => load(), [load]);

  async function handleStatusChange(
    submissionId: string,
    status: "pending" | "submitted" | "late" | "graded",
  ) {
    setSavingId(submissionId);
    try {
      const updated = await client.updateSubmission(submissionId, { status });
      setSubmissions((prev) => prev.map((s) => (s.id === submissionId ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update submission.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleArchiveToggle() {
    if (!homeworkRow) return;
    setIsActing(true);
    try {
      const updated = homeworkRow.isDeleted
        ? await client.restoreHomework(id)
        : await client.archiveHomework(id);
      setHomeworkRow(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  if (error && !homeworkRow) {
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

  if (!homeworkRow) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">{homeworkRow.title}</h1>

      <Card>
        <p className="mb-2 text-sm text-neutral-600">
          {homeworkRow.description ?? "No description."}
        </p>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-neutral-500">Assigned</dt>
            <dd className="text-sm text-neutral-900">{homeworkRow.assignedDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Due</dt>
            <dd className="text-sm text-neutral-900">{homeworkRow.dueDate}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Submissions ({submissions.length})
        </h2>
        {error && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {error}
          </p>
        )}
        <ul className="divide-y divide-neutral-200">
          {submissions.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm text-neutral-900">
                {studentNames[s.studentId] ?? s.studentId}
              </span>
              <div className="flex gap-1">
                {STATUS_OPTIONS.map((opt) => (
                  <PermissionGuard key={opt.value} permission="homework:update">
                    <button
                      type="button"
                      disabled={savingId === s.id}
                      onClick={() => void handleStatusChange(s.id, opt.value)}
                      className={`min-h-11 rounded-lg px-2 text-xs font-medium disabled:opacity-50 ${
                        s.status === opt.value
                          ? "bg-brand text-white"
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

      <PermissionGuard permission="homework:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {homeworkRow.isDeleted ? "Restore Homework" : "Archive Homework"}
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={homeworkRow.isDeleted ? "Restore Homework" : "Archive Homework"}
        message={
          homeworkRow.isDeleted
            ? "This will make the Homework active again."
            : "This will soft-delete the Homework. It can be restored later."
        }
        confirmLabel={homeworkRow.isDeleted ? "Restore" : "Archive"}
        variant={homeworkRow.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
