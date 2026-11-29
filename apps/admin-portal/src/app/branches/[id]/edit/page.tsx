"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBranchApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateBranchSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="branch:update">
      <DashboardLayout>
        <EditBranchForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const EMPTY_FIELDS = {
  name: "",
  code: "",
  contactEmail: "",
  contactPhone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  timezone: "",
  workingHoursStart: "",
  workingHoursEnd: "",
};

function EditBranchForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getBranch(id).then((branch) => {
      if (cancelled) return;
      setFields({
        name: branch.name,
        code: branch.code,
        contactEmail: branch.contactEmail ?? "",
        contactPhone: branch.contactPhone ?? "",
        addressLine1: branch.addressLine1 ?? "",
        addressLine2: branch.addressLine2 ?? "",
        city: branch.city ?? "",
        state: branch.state ?? "",
        postalCode: branch.postalCode ?? "",
        country: branch.country ?? "",
        timezone: branch.timezone ?? "",
        workingHoursStart: branch.workingHoursStart ?? "",
        workingHoursEnd: branch.workingHoursEnd ?? "",
      });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  function set(key: keyof typeof fields, value: string) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    setIsUploadingLogo(true);
    try {
      await client.uploadBranchLogo(id, file);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : "Could not upload logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const cleaned = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v || undefined]));
    const parsed = updateBranchSchema.safeParse(cleaned);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateBranch(id, parsed.data);
      router.push(`/branches/${id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={5} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Edit Branch</h1>
      <Card>
        <Form onSubmit={handleSubmit}>
          {formError && (
            <p
              role="alert"
              className="border-danger/25 bg-danger-soft text-danger rounded-xl border p-3 text-sm"
            >
              {formError}
            </p>
          )}
          <FormSection title="Basics">
            <FormField>
              <Label htmlFor="name">Branch name</Label>
              <Input id="name" value={fields.name} onChange={(e) => set("name", e.target.value)} />
              <FieldError id="name-error" message={fieldErrors.name} />
            </FormField>
            <FormField>
              <Label htmlFor="code">Branch code</Label>
              <Input
                id="code"
                value={fields.code}
                onChange={(e) => set("code", e.target.value.toUpperCase())}
              />
              <FieldError id="code-error" message={fieldErrors.code} />
            </FormField>
          </FormSection>

          <FormSection title="Logo">
            <FormField>
              <Label htmlFor="logo">Branch logo</Label>
              <input
                id="logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleLogoChange(e)}
                disabled={isUploadingLogo}
                className="file:bg-brand block w-full text-sm text-neutral-700 file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
              {isUploadingLogo && <p className="mt-2 text-sm text-neutral-600">Uploading…</p>}
              {logoError && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {logoError}
                </p>
              )}
            </FormField>
          </FormSection>

          <FormSection title="Contact">
            <FormField>
              <Label htmlFor="contactEmail">Contact email</Label>
              <Input
                id="contactEmail"
                type="email"
                value={fields.contactEmail}
                onChange={(e) => set("contactEmail", e.target.value)}
              />
              <FieldError id="email-error" message={fieldErrors.contactEmail} />
            </FormField>
            <FormField>
              <Label htmlFor="contactPhone">Contact phone</Label>
              <Input
                id="contactPhone"
                value={fields.contactPhone}
                onChange={(e) => set("contactPhone", e.target.value)}
              />
            </FormField>
          </FormSection>

          <FormSection title="Working Hours & Time Zone">
            <FormField>
              <Label htmlFor="workingHoursStart">Opens (HH:MM)</Label>
              <Input
                id="workingHoursStart"
                placeholder="09:00"
                value={fields.workingHoursStart}
                onChange={(e) => set("workingHoursStart", e.target.value)}
              />
              <FieldError id="start-error" message={fieldErrors.workingHoursStart} />
            </FormField>
            <FormField>
              <Label htmlFor="workingHoursEnd">Closes (HH:MM)</Label>
              <Input
                id="workingHoursEnd"
                placeholder="17:00"
                value={fields.workingHoursEnd}
                onChange={(e) => set("workingHoursEnd", e.target.value)}
              />
              <FieldError id="end-error" message={fieldErrors.workingHoursEnd} />
            </FormField>
            <FormField>
              <Label htmlFor="timezone">Time zone</Label>
              <Input
                id="timezone"
                placeholder="Asia/Kolkata"
                value={fields.timezone}
                onChange={(e) => set("timezone", e.target.value)}
              />
            </FormField>
          </FormSection>

          <FormSection title="Address">
            <FormField>
              <Label htmlFor="addressLine1">Address line 1</Label>
              <Input
                id="addressLine1"
                value={fields.addressLine1}
                onChange={(e) => set("addressLine1", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="addressLine2">Address line 2</Label>
              <Input
                id="addressLine2"
                value={fields.addressLine2}
                onChange={(e) => set("addressLine2", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="city">City</Label>
              <Input id="city" value={fields.city} onChange={(e) => set("city", e.target.value)} />
            </FormField>
            <FormField>
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={fields.state}
                onChange={(e) => set("state", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="postalCode">Postal code</Label>
              <Input
                id="postalCode"
                value={fields.postalCode}
                onChange={(e) => set("postalCode", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={fields.country}
                onChange={(e) => set("country", e.target.value)}
              />
            </FormField>
          </FormSection>

          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}
