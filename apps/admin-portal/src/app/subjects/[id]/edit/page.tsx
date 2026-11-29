"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSubjectApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateSubjectSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="subject:update">
      <DashboardLayout>
        <EditSubjectForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function EditSubjectForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState({
    name: "",
    code: "",
    type: "core" as "core" | "elective",
    displayOrder: "0",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getSubject(id).then((subject) => {
      if (cancelled) return;
      setFields({
        name: subject.name,
        code: subject.code,
        type: subject.type,
        displayOrder: String(subject.displayOrder),
      });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [client, id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = updateSubjectSchema.safeParse(fields);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateSubject(id, parsed.data);
      router.push(`/subjects/${id}`);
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
      <h1 className="page-title mb-6">Edit Subject</h1>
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
            <Label htmlFor="name">Subject name</Label>
            <Input
              id="name"
              value={fields.name}
              onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Subject code</Label>
            <Input
              id="code"
              value={fields.code}
              onChange={(e) => setFields((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
            />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="type">Type</Label>
            <Select
              id="type"
              value={fields.type}
              onChange={(e) =>
                setFields((f) => ({ ...f, type: e.target.value as "core" | "elective" }))
              }
            >
              <option value="core">Core</option>
              <option value="elective">Elective</option>
            </Select>
          </FormField>
          <FormField>
            <Label htmlFor="displayOrder">Display order</Label>
            <Input
              id="displayOrder"
              type="number"
              min={0}
              value={fields.displayOrder}
              onChange={(e) => setFields((f) => ({ ...f, displayOrder: e.target.value }))}
            />
            <FieldError id="displayOrder-error" message={fieldErrors.displayOrder} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}
