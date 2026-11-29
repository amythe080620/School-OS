"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { RequireAuth, createProfileApiClient, type SessionListItem } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SessionsPage() {
  return (
    <RequireAuth>
      <SessionsContent />
    </RequireAuth>
  );
}

function SessionsContent() {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [terminatingId, setTerminatingId] = useState<string | null>(null);
  const [terminateError, setTerminateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await client.getSessions();
      setSessions(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load active sessions.");
    }
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    client
      .getSessions()
      .then((data) => {
        if (cancelled) return;
        setSessions(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load active sessions.");
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function handleTerminate(sessionId: string) {
    setTerminateError(null);
    setTerminatingId(sessionId);
    try {
      await client.terminateSession(sessionId);
      await load();
    } catch (err) {
      setTerminateError(err instanceof Error ? err.message : "Could not terminate session.");
    } finally {
      setTerminatingId(null);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {loadError}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Active Sessions</h1>

      {terminateError && (
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-3 text-sm"
        >
          {terminateError}
        </p>
      )}

      {sessions === null ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading sessions">
          <div className="h-20 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-20 animate-pulse rounded-lg bg-neutral-200" />
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-neutral-600">No active sessions found.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <Card key={session.id}>
              <p className="text-sm font-medium text-neutral-900">
                {session.deviceInfo ?? "Unknown device"}
              </p>
              <p className="text-xs text-neutral-500">{session.ipAddress ?? "Unknown location"}</p>
              <p className="mt-1 text-xs text-neutral-500">
                Last active: {new Date(session.lastSeenAt).toLocaleString()}
              </p>
              <Button
                type="button"
                variant="destructive"
                className="mt-3"
                isLoading={terminatingId === session.id}
                onClick={() => void handleTerminate(session.id)}
              >
                End session
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Link href="/account" className="block text-sm text-neutral-600 underline">
        Back to My Account
      </Link>
    </div>
  );
}
