"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createParentApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateParentSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditParentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="parent:update">
      <DashboardLayout>
        <EditParentForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const EMPTY_FIELDS = {
  fullName: "",
  mobileNumber: "",
  alternateMobileNumber: "",
  email: "",
  occupation: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
};

function EditParentForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createParentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getParent(id).then((p) => {
      if (cancelled) return;
      setFields({
        fullName: p.fullName,
        mobileNumber: p.mobileNumber ?? "",
        alternateMobileNumber: p.alternateMobileNumber ?? "",
        email: p.email ?? "",
        occupation: p.occupation ?? "",
        addressLine1: p.addressLine1 ?? "",
        addressLine2: p.addressLine2 ?? "",
        city: p.city ?? "",
        state: p.state ?? "",
        postalCode: p.postalCode ?? "",
        country: p.country ?? "",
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const cleaned = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v || undefined]));
    const parsed = updateParentSchema.safeParse(cleaned);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateParent(id, parsed.data);
      router.push(`/parents/${id}`);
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
      <h1 className="page-title mb-6">Edit Parent</h1>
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
          <FormSection title="Identity">
            <FormField>
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fields.fullName}
                onChange={(e) => set("fullName", e.target.value)}
              />
              <FieldError id="fullName-error" message={fieldErrors.fullName} />
            </FormField>
          </FormSection>

          <FormSection title="Contact">
            <FormField>
              <Label htmlFor="mobileNumber">Mobile number</Label>
              <Input
                id="mobileNumber"
                value={fields.mobileNumber}
                onChange={(e) => set("mobileNumber", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="alternateMobileNumber">Alternate mobile number</Label>
              <Input
                id="alternateMobileNumber"
                value={fields.alternateMobileNumber}
                onChange={(e) => set("alternateMobileNumber", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={fields.email}
                onChange={(e) => set("email", e.target.value)}
              />
              <FieldError id="email-error" message={fieldErrors.email} />
            </FormField>
          </FormSection>

          <FormSection title="Other">
            <FormField>
              <Label htmlFor="occupation">Occupation</Label>
              <Input
                id="occupation"
                value={fields.occupation}
                onChange={(e) => set("occupation", e.target.value)}
              />
            </FormField>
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
