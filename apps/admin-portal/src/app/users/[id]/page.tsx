"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import {
  createUserApiClient,
  type UserData,
  type UserRoleData,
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

export default function UserDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <DashboardLayout>
        <UserDetails id={id} />
      </DashboardLayout>
    </RequireAuth>
  );
}

function UserDetails({ id }: { id: string }) {
  const [client] = useState(() => createUserApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const [user, setUser] = useState<UserData | null>(null);
  const [roles, setRoles] = useState<UserRoleData[]>([]);
  const [assignableRoles, setAssignableRoles] = useState<UserRoleData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isActing, setIsActing] = useState(false);

  const [newRoleName, setNewRoleName] = useState("");
  const [roleError, setRoleError] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    Promise.all([client.getUser(id), client.getUserRoles(id), client.getAssignableRoles()])
      .then(([userData, roleData, assignable]) => {
        if (cancelled) return;
        setUser(userData);
        setRoles(roleData);
        setAssignableRoles(assignable);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load User.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  useEffect(() => load(), [load]);

  async function handleActivateToggle() {
    if (!user) return;
    setIsActing(true);
    try {
      const updated = user.isDeleted
        ? await client.activateUser(id)
        : await client.deactivateUser(id);
      setUser(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setIsActing(false);
      setConfirmOpen(false);
    }
  }

  async function handleAssignRole() {
    if (!newRoleName) return;
    setRoleError(null);
    setIsAssigning(true);
    try {
      await client.assignRole(id, newRoleName);
      setRoles(await client.getUserRoles(id));
      setNewRoleName("");
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : "Could not assign role.");
    } finally {
      setIsAssigning(false);
    }
  }

  async function handleRevokeRole(roleName: string) {
    setRoleError(null);
    try {
      await client.revokeRole(id, roleName);
      setRoles(await client.getUserRoles(id));
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : "Could not revoke role.");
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

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{user.fullName}</h1>
        <PermissionGuard permission="user:update">
          <Link href={`/users/${id}/edit`}>
            <Button type="button" variant="secondary" className="w-auto">
              Edit
            </Button>
          </Link>
        </PermissionGuard>
      </div>

      <Card>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">Email</dt>
            <dd className="text-sm text-neutral-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Status</dt>
            <dd className="text-sm text-neutral-900">
              {user.isDeleted ? "Deactivated" : "Active"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Last login</dt>
            <dd className="text-sm text-neutral-900">
              {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}
            </dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Roles</h2>
        {roleError && (
          <p
            role="alert"
            className="border-danger/25 bg-danger-soft text-danger mb-3 rounded-xl border p-3 text-sm"
          >
            {roleError}
          </p>
        )}
        {roles.length === 0 ? (
          <EmptyState title="No roles assigned yet" />
        ) : (
          <ul className="mb-4 space-y-2">
            {roles.map((r) => (
              <li
                key={r.roleId}
                className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              >
                <span>{r.roleDisplayName}</span>
                <PermissionGuard permission="user:update">
                  <button
                    type="button"
                    onClick={() => void handleRevokeRole(r.roleName)}
                    className="min-h-11 text-red-600 underline"
                  >
                    Revoke
                  </button>
                </PermissionGuard>
              </li>
            ))}
          </ul>
        )}
        <PermissionGuard permission="user:update">
          {assignableRoles.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                className="sm:flex-1"
              >
                <option value="">Select a role…</option>
                {assignableRoles.map((r) => (
                  <option key={r.roleId} value={r.roleName}>
                    {r.roleDisplayName}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                className="w-auto"
                isLoading={isAssigning}
                onClick={() => void handleAssignRole()}
              >
                Assign
              </Button>
            </div>
          )}
        </PermissionGuard>
      </Card>

      <PermissionGuard permission="user:update">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="destructive"
            className="w-auto"
            onClick={() => setConfirmOpen(true)}
          >
            {user.isDeleted ? "Activate User" : "Deactivate User"}
          </Button>
        </div>
      </PermissionGuard>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleActivateToggle()}
        title={user.isDeleted ? "Activate User" : "Deactivate User"}
        message={
          user.isDeleted
            ? "This will restore the user's ability to sign in."
            : "This will prevent the user from signing in. It can be reversed later."
        }
        confirmLabel={user.isDeleted ? "Activate" : "Deactivate"}
        variant={user.isDeleted ? "primary" : "destructive"}
        isConfirming={isActing}
      />
    </div>
  );
}
