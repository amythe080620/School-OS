"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  createExamApiClient,
  createStudentApiClient,
  type ExamData,
  type ExamResultData,
  type StudentData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkeletonStack } from "@/components/ui/skeleton";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <ExamDetail id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function ExamDetail({ id }: { id: string }) {
  const [client] = useState(() => createExamApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [examRow, setExamRow] = useState<ExamData | null>(null);
  const [roster, setRoster] = useState<StudentData[]>([]);
  const [results, setResults] = useState<ExamResultData[]>([]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    client
      .getExam(id)
      .then(async (examData) => {
        if (cancelled) return;
        setExamRow(examData);
        const [rosterRes, resultsRes] = await Promise.all([
          studentClient.listStudents({
            sectionId: examData.sectionId,
            pageSize: 500,
            sortBy: "firstName",
            sortOrder: "asc",
          }),
          client.getExamResults(id),
        ]);
        if (cancelled) return;
        setRoster(rosterRes.items);
        setResults(resultsRes);
        const initial: Record<string, string> = {};
        for (const s of rosterRes.items) {
          const existing = resultsRes.find((r) => r.studentId === s.id);
          initial[s.id] = existing?.marksObtained != null ? String(existing.marksObtained) : "";
        }
        setMarks(initial);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Exam.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, studentClient, id]);

  useEffect(() => load(), [load]);

  async function handleSaveResults() {
    setIsSaving(true);
    setError(null);
    try {
      const entries = roster
        .filter((s) => marks[s.id] !== "")
        .map((s) => ({ studentId: s.id, marksObtained: Number(marks[s.id]) }));
      if (entries.length === 0) {
        setError("Enter at least one Student's marks before saving.");
        return;
      }
      const updated = await client.recordExamResults(id, entries);
      setResults(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save results.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleArchiveToggle() {
    if (!examRow) return;
    setIsActing(true);
    try {
      const updated = examRow.isDeleted
        ? await client.restoreExam(id)
        : await client.archiveExam(id);
      setExamRow(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  if (error && !examRow) {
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

  if (!examRow) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">{examRow.name}</h1>

      <Card>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs text-neutral-500">Date</dt>
            <dd className="text-sm text-neutral-900">{examRow.examDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Type</dt>
            <dd className="text-sm text-neutral-900">{examRow.examType.replace("_", " ")}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Max marks</dt>
            <dd className="text-sm text-neutral-900">{examRow.maxMarks}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Passing marks</dt>
            <dd className="text-sm text-neutral-900">{examRow.passingMarks ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Results</h2>
        {error && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {error}
          </p>
        )}
        <ul className="divide-y divide-neutral-200">
          {roster.map((s) => {
            const existing = results.find((r) => r.studentId === s.id);
            return (
              <li key={s.id} className="flex items-center justify-between gap-2 py-3">
                <span className="text-sm text-neutral-900">
                  {s.firstName} {s.lastName}
                </span>
                <PermissionGuard permission="exam:update">
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      className="w-20"
                      value={marks[s.id] ?? ""}
                      onChange={(e) => setMarks((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      placeholder="—"
                    />
                    <span className="text-xs text-neutral-500">/ {examRow.maxMarks}</span>
                  </div>
                </PermissionGuard>
                {!existing && (
                  <span className="hidden text-xs text-neutral-400 sm:inline">Not recorded</span>
                )}
              </li>
            );
          })}
        </ul>
        <PermissionGuard permission="exam:update">
          <Button
            type="button"
            className="mt-4"
            isLoading={isSaving}
            onClick={() => void handleSaveResults()}
          >
            Save Results
          </Button>
        </PermissionGuard>
      </Card>

      <PermissionGuard permission="exam:delete">
        <Button
          type="button"
          variant="destructive"
          className="w-auto"
          onClick={() => setConfirmOpen(true)}
        >
          {examRow.isDeleted ? "Restore Exam" : "Archive Exam"}
        </Button>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={examRow.isDeleted ? "Restore Exam" : "Archive Exam"}
        message={
          examRow.isDeleted
            ? "This will make the Exam active again."
            : "This will soft-delete the Exam. It can be restored later."
        }
        confirmLabel={examRow.isDeleted ? "Restore" : "Archive"}
        variant={examRow.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
