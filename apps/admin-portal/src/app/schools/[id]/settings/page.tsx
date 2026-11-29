"use client";

import { useState, useEffect, use } from "react";
import {
  createSchoolApiClient,
  type SchoolSettingsData,
  RequirePermissionPage,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SkeletonStack } from "@/components/ui/skeleton";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function SchoolSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="school:read">
      <DashboardLayout>
        <SchoolSettingsContent id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function SchoolSettingsContent({ id }: { id: string }) {
  const [client] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [settings, setSettings] = useState<SchoolSettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    client
      .getSchoolSettings(id)
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load settings.");
      });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  async function updateField(patch: Partial<SchoolSettingsData>) {
    if (!settings) return;
    setSettings({ ...settings, ...patch });
    setSaveStatus("saving");
    try {
      await client.updateSchoolSettings(id, patch);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <p
          role="alert"
          className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-4 text-sm"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">School Settings</h1>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Regional</h2>
        <div className="space-y-4">
          <div>
            <Label htmlFor="timezone">Time zone</Label>
            <Select
              id="timezone"
              value={settings.timezone}
              onChange={(e) => void updateField({ timezone: e.target.value })}
            >
              <option value="UTC">UTC</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Europe/London">Europe/London</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="locale">Language</Label>
            <Select
              id="locale"
              value={settings.locale}
              onChange={(e) => void updateField({ locale: e.target.value })}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="currency">Currency</Label>
            <Select
              id="currency"
              value={settings.currency}
              onChange={(e) => void updateField({ currency: e.target.value })}
            >
              <option value="INR">INR — Indian Rupee</option>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="dateFormat">Date format</Label>
            <Select
              id="dateFormat"
              value={settings.dateFormat}
              onChange={(e) => void updateField({ dateFormat: e.target.value })}
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-base font-bold tracking-tight text-neutral-900">Academic Year</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="academicYearStartMonth">Starts</Label>
            <Select
              id="academicYearStartMonth"
              value={settings.academicYearStartMonth}
              onChange={(e) => void updateField({ academicYearStartMonth: Number(e.target.value) })}
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="academicYearEndMonth">Ends</Label>
            <Select
              id="academicYearEndMonth"
              value={settings.academicYearEndMonth}
              onChange={(e) => void updateField({ academicYearEndMonth: Number(e.target.value) })}
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <div role="status" aria-live="polite" className="text-sm text-neutral-500">
        {saveStatus === "saving" && "Saving…"}
        {saveStatus === "saved" && "Saved."}
        {saveStatus === "error" && (
          <span className="text-red-600">Could not save. Please try again.</span>
        )}
      </div>
    </div>
  );
}
