"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createSubjectApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  type SubjectData,
  type SubjectAvailabilityData,
  type BranchData,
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

export default function SubjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <SubjectDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function SubjectDetails({ id }: { id: string }) {
  const [client] = useState(() => createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [subject, setSubject] = useState<SubjectData | null>(null);
  const [availability, setAvailability] = useState<SubjectAvailabilityData[]>([]);
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const [newBranchId, setNewBranchId] = useState("");
  const [newSessionId, setNewSessionId] = useState("");
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([
      client.getSubject(id),
      client.getSubjectAvailability(id),
      branchClient.listBranches({ pageSize: 100 }),
      sessionClient.listSessions({ pageSize: 100 }),
    ])
      .then(([subjectData, availabilityData, branchRes, sessionRes]) => {
        if (cancelled) return;
        setSubject(subjectData);
        setAvailability(availabilityData);
        setBranches(branchRes.items);
        setSessions(sessionRes.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Subject.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, branchClient, sessionClient, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!subject) return;
    setIsActing(true);
    try {
      const updated = subject.isDeleted
        ? await client.restoreSubject(id)
        : await client.archiveSubject(id);
      setSubject(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!subject) return;
    setIsActing(true);
    try {
      const updated = await client.setSubjectStatus(
        id,
        subject.status === "active" ? "inactive" : "active",
      );
      setSubject(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
    }
  }

  async function handleAddAvailability() {
    if (!newBranchId || !newSessionId) return;
    setAvailabilityError(null);
    try {
      await client.addSubjectAvailability(id, newBranchId, newSessionId);
      const updated = await client.getSubjectAvailability(id);
      setAvailability(updated);
      setNewBranchId("");
      setNewSessionId("");
    } catch (err) {
      setAvailabilityError(err instanceof Error ? err.message : "Could not add mapping.");
    }
  }

  async function handleRemoveAvailability(branchId: string, academicSessionId: string) {
    setAvailabilityError(null);
    try {
      await client.removeSubjectAvailability(id, branchId, academicSessionId);
      const updated = await client.getSubjectAvailability(id);
      setAvailability(updated);
    } catch (err) {
      setAvailabilityError(err instanceof Error ? err.message : "Could not remove mapping.");
    }
  }

  function branchName(branchId: string) {
    return branches.find((b) => b.id === branchId)?.name ?? branchId;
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

  if (!subject) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{subject.name}</h1>
        <PermissionGuard permission="subject:update">
          <Link href={`/subjects/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Code</dt>
            <dd className="text-sm text-neutral-900">{subject.code}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Type</dt>
            <dd className="text-sm text-neutral-900">{subject.type}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {subject.isDeleted ? "Archived" : subject.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Display order</dt>
            <dd className="text-sm text-neutral-900">{subject.displayOrder}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Branch &amp; Session Availability
        </h2>
        {availabilityError && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {availabilityError}
          </p>
        )}
        {availability.length === 0 ? (
          <EmptyState
            title="Not available in any Branch yet"
            message="Add a Branch and Academic Session below."
          />
        ) : (
          <ul className="mb-4 space-y-2">
            {availability.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              >
                <span>
                  {branchName(a.branchId)} — {sessionName(a.academicSessionId)}
                </span>
                <PermissionGuard permission="subject:update">
                  <button
                    type="button"
                    onClick={() => void handleRemoveAvailability(a.branchId, a.academicSessionId)}
                    className="min-h-11 text-red-600 underline"
                  >
                    Remove
                  </button>
                </PermissionGuard>
              </li>
            ))}
          </ul>
        )}
        <PermissionGuard permission="subject:update">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select
              value={newBranchId}
              onChange={(e) => setNewBranchId(e.target.value)}
              className="sm:flex-1"
            >
              <option value="">Select Branch…</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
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
            <Button type="button" className="w-auto" onClick={() => void handleAddAvailability()}>
              Add
            </Button>
          </div>
        </PermissionGuard>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="subject:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {subject.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="subject:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {subject.isDeleted ? "Restore Subject" : "Archive Subject"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={subject.isDeleted ? "Restore Subject" : "Archive Subject"}
        message={
          subject.isDeleted
            ? "This will make the Subject active again."
            : "This will soft-delete the Subject. It can be restored later."
        }
        confirmLabel={subject.isDeleted ? "Restore" : "Archive"}
        variant={subject.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
