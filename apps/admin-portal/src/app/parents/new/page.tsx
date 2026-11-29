"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createParentApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createParentSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";

export default function CreateParentPage() {
  return (
    <RequirePermissionPage permission="parent:create">
      <DashboardLayout>
        <CreateParentForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateParentForm() {
  const router = useRouter();
  const [client] = useState(() => createParentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [alternateMobileNumber, setAlternateMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [occupation, setOccupation] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createParentSchema.safeParse({
      fullName,
      mobileNumber: mobileNumber || undefined,
      alternateMobileNumber: alternateMobileNumber || undefined,
      email: email || undefined,
      occupation: occupation || undefined,
      addressLine1: addressLine1 || undefined,
      city: city || undefined,
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const newParent = await client.createParent(parsed.data);
      router.push(`/parents/${newParent.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Parent.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Parent</h1>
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
              <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <FieldError id="fullName-error" message={fieldErrors.fullName} />
            </FormField>
          </FormSection>

          <FormSection title="Contact">
            <FormField>
              <Label htmlFor="mobileNumber">Mobile number</Label>
              <Input
                id="mobileNumber"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="alternateMobileNumber">Alternate mobile number</Label>
              <Input
                id="alternateMobileNumber"
                value={alternateMobileNumber}
                onChange={(e) => setAlternateMobileNumber(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <FieldError id="email-error" message={fieldErrors.email} />
            </FormField>
          </FormSection>

          <FormSection title="Other">
            <FormField>
              <Label htmlFor="occupation">Occupation</Label>
              <Input
                id="occupation"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="addressLine1">Address</Label>
              <Input
                id="addressLine1"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="city">City</Label>
              <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
            </FormField>
          </FormSection>

          <Button type="submit" isLoading={isSubmitting}>
            Create Parent
          </Button>
        </Form>
      </Card>
    </div>
  );
}
