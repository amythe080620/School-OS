"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createStudentApiClient,
  type StudentData,
  type StudentDocumentData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function StudentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <StudentDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function StudentDetails({ id }: { id: string }) {
  const [client] = useState(() => createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [student, setStudent] = useState<StudentData | null>(null);
  const [documents, setDocuments] = useState<StudentDocumentData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([client.getStudent(id), client.getStudentDocuments(id)])
      .then(([studentData, docs]) => {
        if (cancelled) return;
        setStudent(studentData);
        setDocuments(docs);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Student.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!student) return;
    setIsActing(true);
    try {
      const updated = student.isDeleted
        ? await client.restoreStudent(id)
        : await client.archiveStudent(id);
      setStudent(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!student) return;
    setIsActing(true);
    try {
      const updated = await client.setStudentStatus(
        id,
        student.status === "active" ? "inactive" : "active",
      );
      setStudent(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
    }
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      await client.uploadStudentPhoto(id, file);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload photo.");
    }
  }

  async function handleDocumentChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      await client.uploadStudentDocument(id, file);
      setDocuments(await client.getStudentDocuments(id));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload document.");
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

  if (!student) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">
          {student.firstName} {student.lastName}
        </h1>
        <PermissionGuard permission="student:update">
          <Link href={`/students/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      {uploadError && (
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-3 text-sm"
        >
          {uploadError}
        </p>
      )}

      <Card>
        <PermissionGuard permission="student:update">
          <label className="mb-4 block">
            <span className="mb-1 block text-xs text-neutral-500">Student photo</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handlePhotoChange(e)}
              className="file:bg-brand block w-full text-sm text-neutral-700 file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </label>
        </PermissionGuard>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Admission number</dt>
            <dd className="text-sm text-neutral-900">{student.admissionNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Roll number</dt>
            <dd className="text-sm text-neutral-900">{student.rollNumber ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {student.isDeleted ? "Archived" : student.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Date of birth</dt>
            <dd className="text-sm text-neutral-900">{student.dateOfBirth ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Guardian</dt>
            <dd className="text-sm text-neutral-900">
              {student.guardianName
                ? `${student.guardianName} (${student.guardianRelation ?? "—"})`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Guardian mobile</dt>
            <dd className="text-sm text-neutral-900">{student.guardianMobile ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Documents</h2>
        {documents.length === 0 ? (
          <EmptyState title="No documents uploaded yet" />
        ) : (
          <ul className="mb-4 space-y-2">
            {documents.map((d) => (
              <li key={d.id} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm">
                {d.documentType ?? "Document"} — {new Date(d.createdAt).toLocaleDateString()}
              </li>
            ))}
          </ul>
        )}
        <PermissionGuard permission="student:update">
          <label className="block">
            <span className="sr-only">Upload document</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => void handleDocumentChange(e)}
              className="file:bg-brand block w-full text-sm text-neutral-700 file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </label>
        </PermissionGuard>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="student:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {student.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="student:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {student.isDeleted ? "Restore Student" : "Archive Student"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={student.isDeleted ? "Restore Student" : "Archive Student"}
        message={
          student.isDeleted
            ? "This will make the Student active again."
            : "This will soft-delete the Student. It can be restored later."
        }
        confirmLabel={student.isDeleted ? "Restore" : "Archive"}
        variant={student.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
