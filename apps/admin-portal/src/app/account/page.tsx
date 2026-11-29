"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import Link from "next/link";
import {
  RequireAuth,
  useAuth,
  createProfileApiClient,
  type ProfileData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * My Account / Profile screen (Task 1.9). Wrapped in RequireAuth
 * (Task 1.7) - a profile screen is inherently protected, there is no
 * "view someone else's profile" mode (Task 1.9's "User can edit only own
 * profile" is enforced server-side, per profile-service.ts's docblock;
 * this screen simply has no UI path to any other user's data at all).
 */
export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountContent />
    </RequireAuth>
  );
}

function AccountContent() {
  const { state } = useAuth();
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const data = await client.getProfile();
      setProfile(data);
      setFullName(data.fullName);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load your profile.");
    }
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    client
      .getProfile()
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setFullName(data.fullName);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load your profile.");
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    if (!fullName.trim()) {
      setSaveError("Full name cannot be empty.");
      return;
    }

    setIsSaving(true);
    try {
      await client.updateProfile({ fullName });
      setSaveSuccess(true);
      await loadProfile();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      await client.uploadAvatar(file);
      await loadProfile();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload avatar.");
    } finally {
      setIsUploading(false);
    }
  }

  if (state.status === "loading" || (!profile && !loadError)) {
    return <ProfileSkeleton />;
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
      <h1 className="page-title">My Account</h1>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Profile Picture
        </h2>
        <label className="block">
          <span className="sr-only">Upload profile picture</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarChange}
            disabled={isUploading}
            className="file:bg-brand block w-full text-sm text-neutral-700 file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
        </label>
        {isUploading && <p className="mt-2 text-sm text-neutral-600">Uploading…</p>}
        {uploadError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {uploadError}
          </p>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">
          Profile Details
        </h2>
        <form onSubmit={handleSave} noValidate>
          {saveError && (
            <p
              role="alert"
              className="border-danger/25 bg-danger-soft text-danger mb-4 rounded-xl border p-3 text-sm"
            >
              {saveError}
            </p>
          )}
          {saveSuccess && (
            <p
              role="status"
              className="border-success/25 bg-success-soft text-success mb-4 rounded-xl border p-3 text-sm"
            >
              Profile updated.
            </p>
          )}

          <div className="mb-4">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={profile?.email ?? ""} disabled readOnly />
          </div>

          <div className="mb-4">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={Boolean(saveError)}
            />
          </div>

          <div className="mb-6 text-sm text-neutral-600">
            Last login:{" "}
            {profile?.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString() : "Never"}
          </div>

          <Button type="submit" isLoading={isSaving}>
            Save changes
          </Button>
        </form>
      </Card>

      <nav className="space-y-2">
        <Link href="/account/change-password" className="block text-sm text-neutral-700 underline">
          Change password
        </Link>
        <Link href="/account/preferences" className="block text-sm text-neutral-700 underline">
          Preferences
        </Link>
        <Link href="/account/sessions" className="block text-sm text-neutral-700 underline">
          Active sessions
        </Link>
      </nav>
    </div>
  );
}

/** Skeleton Loading (Task 1.9's explicit requirement, 05_UI_UX_DESIGN_SYSTEM.md Section 29). */
function ProfileSkeleton() {
  return (
    <div
      className="mx-auto max-w-lg space-y-6 px-4 py-6 sm:px-6 lg:py-8"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="h-6 w-32 animate-pulse rounded bg-neutral-200" />
      <div className="h-32 animate-pulse rounded-lg bg-neutral-200" />
      <div className="h-48 animate-pulse rounded-lg bg-neutral-200" />
    </div>
  );
}
