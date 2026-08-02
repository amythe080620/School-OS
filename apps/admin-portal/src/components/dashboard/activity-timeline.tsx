"use client";

import { useState, useEffect } from "react";
import { createProfileApiClient, type ActivityItem } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { SkeletonStack } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Activity Timeline (Task 1.10). Real data from audit_log_entry via
 * GET /v1/activity (apps/api/src/modules/activity) - not a fabricated
 * business widget, a read-only view of already-real auth/profile/RBAC
 * events.
 */
const ACTION_LABELS: Record<string, string> = {
  login_success: "Signed in",
  logout: "Signed out",
  profile_updated: "Updated profile",
  avatar_updated: "Updated profile picture",
  password_changed: "Changed password",
  preferences_updated: "Updated preferences",
  session_terminated: "Ended a session",
  email_verified: "Verified email",
  role_assigned: "Role assigned",
  role_revoked: "Role revoked",
};

export function ActivityTimeline() {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    client
      .getActivity()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load activity.");
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {error}
      </p>
    );
  }

  if (items === null) {
    return <SkeletonStack count={3} />;
  }

  if (items.length === 0) {
    return <EmptyState title="No recent activity" />;
  }

  return (
    <ol className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3 text-sm">
          <span
            aria-hidden="true"
            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400"
          />
          <div>
            <p className="text-neutral-900">{ACTION_LABELS[item.action] ?? item.action}</p>
            <p className="text-xs text-neutral-500">{new Date(item.createdAt).toLocaleString()}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
