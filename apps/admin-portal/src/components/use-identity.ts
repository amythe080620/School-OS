"use client";

import { useEffect, useState } from "react";
import { createProfileApiClient, useAuth } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { displayName, initialsFromName, roleLabel } from "@/lib/identity";

/**
 * Signed-in identity for display (greeting, header, sidebar, drawer).
 * The session only carries the email, so the real full name comes from
 * GET /v1/profile - fetched once per page load and shared by every
 * consumer; until it arrives (or if it fails) a name derived from the
 * email is shown.
 */
let cache: { userId: string; name: string } | null = null;
let inflight: { userId: string; promise: Promise<string | null> } | null = null;

function loadProfileName(userId: string): Promise<string | null> {
  if (inflight?.userId === userId) return inflight.promise;
  const promise = createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL)
    .getProfile()
    .then((p) => p.fullName?.trim() || null)
    .catch(() => null);
  inflight = { userId, promise };
  return promise;
}

export function useIdentity() {
  const { state } = useAuth();
  const authed = state.status === "authenticated";
  const userId = authed ? state.session.userId : null;
  const email = authed ? state.session.userEmail : "";

  const [profileName, setProfileName] = useState<string | null>(
    cache && cache.userId === userId ? cache.name : null,
  );

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void loadProfileName(userId).then((name) => {
      if (!name) return;
      cache = { userId, name };
      if (!cancelled) setProfileName(name);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const name = profileName ?? (email ? displayName(email) : "");
  return {
    authed,
    email,
    name,
    firstName: name.split(" ")[0] ?? name,
    initials: initialsFromName(name),
    role: authed ? roleLabel(state.session.isSuperAdmin, state.roles) : "",
  };
}
