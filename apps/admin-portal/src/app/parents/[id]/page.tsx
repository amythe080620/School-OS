"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createParentApiClient,
  createStudentApiClient,
  type ParentData,
  type StudentGuardianRelationshipData,
  type StudentData,
  PermissionGuard,
  RequireAuth,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export default function ParentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <ParentDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function ParentDetails({ id }: { id: string }) {
  const [client] = useState(() => createParentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [parentRecord, setParentRecord] = useState<ParentData | null>(null);
  const [relationships, setRelationships] = useState<StudentGuardianRelationshipData[]>([]);
  const [studentNames, setStudentNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [admissionNumber, setAdmissionNumber] = useState("");
  const [relationLabel, setRelationLabel] = useState("");
  const [isEmergencyContact, setIsEmergencyContact] = useState(false);
  const [mappingError, setMappingError] = useState<string | null>(null);
  const [isMapping, setIsMapping] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([client.getParent(id), client.getParentRelationships(id)])
      .then(async ([parentData, rels]) => {
        if (cancelled) return;
        setParentRecord(parentData);
        setRelationships(rels);
        const names: Record<string, string> = {};
        await Promise.all(
          rels.map(async (r) => {
            try {
              const s: StudentData = await studentClient.getStudent(r.studentId);
              names[r.studentId] = `${s.firstName} ${s.lastName} (${s.admissionNumber})`;
            } catch {
              names[r.studentId] = r.studentId;
            }
          }),
        );
        if (!cancelled) setStudentNames(names);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load Parent.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, studentClient, id]);

  useEffect(() => load(), [load]);

  async function handleArchiveToggle() {
    if (!parentRecord) return;
    setIsActing(true);
    try {
      const updated = parentRecord.isDeleted
        ? await client.restoreParent(id)
        : await client.archiveParent(id);
      setParentRecord(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleStatusToggle() {
    if (!parentRecord) return;
    setIsActing(true);
    try {
      const updated = await client.setParentStatus(
        id,
        parentRecord.status === "active" ? "inactive" : "active",
      );
      setParentRecord(updated);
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
      await client.uploadParentPhoto(id, file);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload photo.");
    }
  }

  async function handleAddRelationship() {
    if (!admissionNumber.trim()) return;
    setMappingError(null);
    setIsMapping(true);
    try {
      const searchResult = await studentClient.listStudents({
        search: admissionNumber.trim(),
        pageSize: 5,
      });
      const target =
        searchResult.items.find((s) => s.admissionNumber === admissionNumber.trim()) ??
        searchResult.items[0];
      if (!target) {
        setMappingError("No Student found with that admission number.");
        return;
      }
      await client.addStudentGuardianRelationship(
        id,
        target.id,
        relationLabel || undefined,
        isEmergencyContact,
      );
      const rels = await client.getParentRelationships(id);
      setRelationships(rels);
      setStudentNames((prev) => ({
        ...prev,
        [target.id]: `${target.firstName} ${target.lastName} (${target.admissionNumber})`,
      }));
      setAdmissionNumber("");
      setRelationLabel("");
      setIsEmergencyContact(false);
    } catch (err) {
      setMappingError(err instanceof Error ? err.message : "Could not add relationship.");
    } finally {
      setIsMapping(false);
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

  if (!parentRecord) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{parentRecord.fullName}</h1>
        <PermissionGuard permission="parent:update">
          <Link href={`/parents/${id}/edit`}>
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
        <PermissionGuard permission="parent:update">
          <label className="mb-4 block">
            <span className="mb-1 block text-xs text-neutral-500">Parent photo</span>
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
            <dt className="text-xs text-neutral-500">Mobile</dt>
            <dd className="text-sm text-neutral-900">{parentRecord.mobileNumber ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Alternate mobile</dt>
            <dd className="text-sm text-neutral-900">
              {parentRecord.alternateMobileNumber ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Email</dt>
            <dd className="text-sm text-neutral-900">{parentRecord.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Occupation</dt>
            <dd className="text-sm text-neutral-900">{parentRecord.occupation ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {parentRecord.isDeleted ? "Archived" : parentRecord.status}
            </dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Linked Students (Relationship View)
        </h2>
        {mappingError && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {mappingError}
          </p>
        )}
        {relationships.length === 0 ? (
          <EmptyState
            title="No Students linked yet"
            message="Add a Student by admission number below."
          />
        ) : (
          <ul className="mb-4 space-y-2">
            {relationships.map((r) => (
              <li key={r.id} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm">
                <div className="font-medium text-neutral-900">
                  {studentNames[r.studentId] ?? r.studentId}
                </div>
                <div className="text-xs text-neutral-500">
                  {r.relationship ?? "Guardian"}
                  {r.isEmergencyContact ? " · Emergency contact" : ""}
                </div>
              </li>
            ))}
          </ul>
        )}
        <PermissionGuard permission="parent:update">
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="sm:flex-1">
                <Label htmlFor="admissionNumber">Student admission number</Label>
                <Input
                  id="admissionNumber"
                  value={admissionNumber}
                  onChange={(e) => setAdmissionNumber(e.target.value)}
                  placeholder="ADM-00001"
                />
              </div>
              <div className="sm:flex-1">
                <Label htmlFor="relationLabel">Relationship</Label>
                <Input
                  id="relationLabel"
                  value={relationLabel}
                  onChange={(e) => setRelationLabel(e.target.value)}
                  placeholder="Mother, Father, Guardian…"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={isEmergencyContact}
                onChange={(e) => setIsEmergencyContact(e.target.checked)}
                className="h-4 w-4"
              />
              Emergency contact
            </label>
            <Button
              type="button"
              className="w-auto"
              isLoading={isMapping}
              onClick={() => void handleAddRelationship()}
            >
              Link Student
            </Button>
          </div>
        </PermissionGuard>
      </Card>

      <div className="flex flex-wrap gap-2">
        <PermissionGuard permission="parent:update">
          <Button
            type="button"
            variant="secondary"
            className="w-auto"
            isLoading={isActing}
            onClick={() => void handleStatusToggle()}
          >
            Mark {parentRecord.status === "active" ? "Inactive" : "Active"}
          </Button>
        </PermissionGuard>
        <PermissionGuard permission="parent:delete">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {parentRecord.isDeleted ? "Restore Parent" : "Archive Parent"}
          </Button>
        </PermissionGuard>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleArchiveToggle()}
        title={parentRecord.isDeleted ? "Restore Parent" : "Archive Parent"}
        message={
          parentRecord.isDeleted
            ? "This will make the Parent active again."
            : "This will soft-delete the Parent. It can be restored later. Existing Student relationships remain intact."
        }
        confirmLabel={parentRecord.isDeleted ? "Restore" : "Archive"}
        variant={parentRecord.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
