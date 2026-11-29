"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { RequireAuth, createProfileApiClient, type PreferencesData } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { useTheme } from "@/components/theme-provider";

export default function PreferencesPage() {
  return (
    <RequireAuth>
      <PreferencesContent />
    </RequireAuth>
  );
}

function PreferencesContent() {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const { theme, setTheme } = useTheme();
  const [preferences, setPreferences] = useState<PreferencesData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    client
      .getPreferences()
      .then((data) => {
        if (cancelled) return;
        setPreferences(data);
        setTheme(data.theme);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load preferences.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, setTheme]);

  async function updateAndPersist(patch: Partial<PreferencesData>) {
    if (!preferences) return;
    const next = { ...preferences, ...patch };
    setPreferences(next);
    if (patch.theme) setTheme(patch.theme);

    setSaveStatus("saving");
    try {
      await client.updatePreferences(patch);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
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

  if (!preferences) {
    return (
      <div
        className="mx-auto max-w-lg space-y-4 px-4 py-6 sm:px-6 lg:py-8"
        aria-busy="true"
        aria-label="Loading preferences"
      >
        <div className="h-6 w-32 animate-pulse rounded bg-neutral-200" />
        <div className="h-64 animate-pulse rounded-lg bg-neutral-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Preferences</h1>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Appearance</h2>
        <Label htmlFor="theme">Theme</Label>
        <select
          id="theme"
          value={theme}
          onChange={(e) => updateAndPersist({ theme: e.target.value as PreferencesData["theme"] })}
          className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Language</h2>
        <Label htmlFor="locale">Language</Label>
        <select
          id="locale"
          value={preferences.locale}
          onChange={(e) => updateAndPersist({ locale: e.target.value })}
          className="min-h-11 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        >
          {/* 05_UI_UX_DESIGN_SYSTEM.md Section 39: Hindi/English/future languages. */}
          <option value="en">English</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Notifications</h2>
        <label className="mb-3 flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={preferences.emailNotificationsEnabled}
            onChange={(e) => updateAndPersist({ emailNotificationsEnabled: e.target.checked })}
            className="h-4 w-4"
          />
          Email notifications
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={preferences.whatsappNotificationsEnabled}
            onChange={(e) => updateAndPersist({ whatsappNotificationsEnabled: e.target.checked })}
            className="h-4 w-4"
          />
          WhatsApp notifications
        </label>
      </Card>

      <div role="status" aria-live="polite" className="text-sm text-neutral-500">
        {saveStatus === "saving" && "Saving…"}
        {saveStatus === "saved" && "Saved."}
        {saveStatus === "error" && (
          <span className="text-red-600">Could not save. Please try again.</span>
        )}
      </div>

      <Link href="/account" className="block text-sm text-neutral-600 underline">
        Back to My Account
      </Link>
    </div>
  );
}
