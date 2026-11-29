"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createStudentApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateStudentSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="student:update">
      <DashboardLayout>
        <EditStudentForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const EMPTY_FIELDS = {
  rollNumber: "",
  firstName: "",
  lastName: "",
  mobileNumber: "",
  email: "",
  guardianName: "",
  guardianRelation: "",
  guardianMobile: "",
  guardianEmail: "",
};

function EditStudentForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getStudent(id).then((student) => {
      if (cancelled) return;
      setFields({
        rollNumber: student.rollNumber ?? "",
        firstName: student.firstName,
        lastName: student.lastName,
        mobileNumber: student.mobileNumber ?? "",
        email: student.email ?? "",
        guardianName: student.guardianName ?? "",
        guardianRelation: student.guardianRelation ?? "",
        guardianMobile: student.guardianMobile ?? "",
        guardianEmail: student.guardianEmail ?? "",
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
    const parsed = updateStudentSchema.safeParse(cleaned);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateStudent(id, parsed.data);
      router.push(`/students/${id}`);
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
      <h1 className="page-title mb-6">Edit Student</h1>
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
              <Label htmlFor="rollNumber">Roll number</Label>
              <Input
                id="rollNumber"
                value={fields.rollNumber}
                onChange={(e) => set("rollNumber", e.target.value)}
              />
              <FieldError id="rollNumber-error" message={fieldErrors.rollNumber} />
            </FormField>
            <FormField>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                value={fields.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
              <FieldError id="firstName-error" message={fieldErrors.firstName} />
            </FormField>
            <FormField>
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                value={fields.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
              <FieldError id="lastName-error" message={fieldErrors.lastName} />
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

          <FormSection title="Guardian">
            <FormField>
              <Label htmlFor="guardianName">Guardian name</Label>
              <Input
                id="guardianName"
                value={fields.guardianName}
                onChange={(e) => set("guardianName", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="guardianRelation">Relation</Label>
              <Input
                id="guardianRelation"
                value={fields.guardianRelation}
                onChange={(e) => set("guardianRelation", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="guardianMobile">Guardian mobile</Label>
              <Input
                id="guardianMobile"
                value={fields.guardianMobile}
                onChange={(e) => set("guardianMobile", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="guardianEmail">Guardian email</Label>
              <Input
                id="guardianEmail"
                type="email"
                value={fields.guardianEmail}
                onChange={(e) => set("guardianEmail", e.target.value)}
              />
              <FieldError id="guardianEmail-error" message={fieldErrors.guardianEmail} />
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
