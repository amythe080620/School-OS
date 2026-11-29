"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createTeacherApiClient,
  createSubjectApiClient,
  createAcademicSessionApiClient,
  type TeacherData,
  type TeacherSubjectMappingData,
  type SubjectData,
  type AcademicSessionData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function TeacherDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <TeacherDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function TeacherDetails({ id }: { id: string }) {
  const [client] = useState(() => createTeacherApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [subjectClient] = useState(() =>
    createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [teacher, setTeacher] = useState<TeacherData | null>(null);
  const [mappings, setMappings] = useState<TeacherSubjectMappingData[]>([]);
  const [subjects, setSubjects] = useState<SubjectData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const [newSubjectId, setNewSubjectId] = useState("");
  const [newSessionId, setNewSessionId] = useState("");
  const [mappingError, setMappingError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([
      client.getTeacher(id),
      client.getTeacherSubjects(id),
      subjectClient.listSubjects({ pageSize: 100 }),
      sessionClient.listSessions({ pageSize: 100 }),
    ])
      .then(([teacherData, mappingData, subjectRes, sessionRes]) => {
        if (cancelled) return;
        setTeacher(teacherData);
        setMappings(mappingData);
        setSubjects(subjectRes.items);
        setSessions(sessionRes.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Teacher.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, subjectClient, sessionClient, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!teacher) return;
    setIsActing(true);
    try {
      const updated = teacher.isDeleted
        ? await client.restoreTeacher(id)
        : await client.archiveTeacher(id);
      setTeacher(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!teacher) return;
    setIsActing(true);
    try {
      const updated = await client.setTeacherStatus(
        id,
        teacher.status === "active" ? "inactive" : "active",
      );
      setTeacher(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
    }
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await client.uploadTeacherPhoto(id, file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload photo.");
    }
  }

  async function handleAddMapping() {
    if (!newSubjectId || !newSessionId) return;
    setMappingError(null);
    try {
      await client.addTeacherSubject(id, newSubjectId, newSessionId);
      setMappings(await client.getTeacherSubjects(id));
      setNewSubjectId("");
      setNewSessionId("");
    } catch (err) {
      setMappingError(err instanceof Error ? err.message : "Could not add mapping.");
    }
  }

  async function handleRemoveMapping(subjectId: string, academicSessionId: string) {
    setMappingError(null);
    try {
      await client.removeTeacherSubject(id, subjectId, academicSessionId);
      setMappings(await client.getTeacherSubjects(id));
    } catch (err) {
      setMappingError(err instanceof Error ? err.message : "Could not remove mapping.");
    }
  }

  function subjectName(subjectId: string) {
    return subjects.find((s) => s.id === subjectId)?.name ?? subjectId;
  }
  function sessionName(sessionId: string) {
    return sessions.find((s) => s.id === sessionId)?.name ?? sessionId;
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

  if (!teacher) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{teacher.fullName}</h1>
        <PermissionGuard permission="teacher:update">
          <Link href={`/teachers/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card>
        <PermissionGuard permission="teacher:update">
          <label className="mb-4 block">
            <span className="mb-1 block text-xs text-neutral-500">Profile photo</span>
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
            <dt className="text-xs text-neutral-500">Teacher code</dt>
            <dd className="text-sm text-neutral-900">{teacher.teacherCode}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Employee ID</dt>
            <dd className="text-sm text-neutral-900">{teacher.employeeId}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {teacher.isDeleted ? "Archived" : teacher.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Designation</dt>
            <dd className="text-sm text-neutral-900">{teacher.designation ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Department</dt>
            <dd className="text-sm text-neutral-900">{teacher.department ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Mobile</dt>
            <dd className="text-sm text-neutral-900">{teacher.mobileNumber ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Email</dt>
            <dd className="text-sm text-neutral-900">{teacher.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Joining date</dt>
            <dd className="text-sm text-neutral-900">{teacher.joiningDate ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Subjects Taught
        </h2>
        {mappingError && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {mappingError}
          </p>
        )}
        {mappings.length === 0 ? (
          <EmptyState
            title="No Subjects assigned yet"
            message="Add a Subject and Academic Session below."
          />
        ) : (
          <ul className="mb-4 space-y-2">
            {mappings.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              >
                <span>
                  {subjectName(m.subjectId)} — {sessionName(m.academicSessionId)}
                </span>
                <PermissionGuard permission="teacher:update">
                  <button
                    type="button"
                    onClick={() => void handleRemoveMapping(m.subjectId, m.academicSessionId)}
                    className="min-h-11 text-red-600 underline"
                  >
                    Remove
                  </button>
                </PermissionGuard>
              </li>
            ))}
          </ul>
        )}
        <PermissionGuard permission="teacher:update">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
              className="sm:flex-1"
            >
              <option value="">Select Subject…</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              value={newSessionId}
              onChange={(e) => setNewSessionId(e.target.value)}
              className="sm:flex-1"
            >
              <option value="">Select Session…</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button type="button" className="w-auto" onClick={() => void handleAddMapping()}>
              Add
            </Button>
          </div>
        </PermissionGuard>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="teacher:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {teacher.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="teacher:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {teacher.isDeleted ? "Restore Teacher" : "Archive Teacher"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={teacher.isDeleted ? "Restore Teacher" : "Archive Teacher"}
        message={
          teacher.isDeleted
            ? "This will make the Teacher active again."
            : "This will soft-delete the Teacher. It can be restored later."
        }
        confirmLabel={teacher.isDeleted ? "Restore" : "Archive"}
        variant={teacher.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
