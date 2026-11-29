"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAcademicSessionApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateAcademicSessionSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditAcademicSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="academic_session:update">
      <DashboardLayout>
        <EditSessionForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function EditSessionForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState({ name: "", code: "", startDate: "", endDate: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getSession(id).then((session) => {
      if (cancelled) return;
      setFields({
        name: session.name,
        code: session.code,
        startDate: session.startDate,
        endDate: session.endDate,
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

    const parsed = updateAcademicSessionSchema.safeParse(fields);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateSession(id, parsed.data);
      router.push(`/academic-sessions/${id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={4} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Edit Academic Session</h1>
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
          <FormField>
            <Label htmlFor="name">Session name</Label>
            <Input id="name" value={fields.name} onChange={(e) => set("name", e.target.value)} />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Session code</Label>
            <Input
              id="code"
              value={fields.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
            />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="startDate">Start date</Label>
            <Input
              id="startDate"
              type="date"
              value={fields.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
            <FieldError id="startDate-error" message={fieldErrors.startDate} />
          </FormField>
          <FormField>
            <Label htmlFor="endDate">End date</Label>
            <Input
              id="endDate"
              type="date"
              value={fields.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
            <FieldError id="endDate-error" message={fieldErrors.endDate} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}
