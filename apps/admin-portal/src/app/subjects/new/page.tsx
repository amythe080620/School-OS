"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSubjectApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createSubjectSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateSubjectPage() {
  return (
    <RequirePermissionPage permission="subject:create">
      <DashboardLayout>
        <CreateSubjectForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateSubjectForm() {
  const router = useRouter();
  const [client] = useState(() => createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<"core" | "elective">("core");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createSubjectSchema.safeParse({ name, code, type });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const newSubject = await client.createSubject(parsed.data);
      router.push(`/subjects/${newSubject.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Subject.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Subject</h1>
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
              placeholder="Mathematics"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Subject code</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="type">Type</Label>
            <Select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as "core" | "elective")}
            >
              <option value="core">Core</option>
              <option value="elective">Elective</option>
            </Select>
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Create Subject
          </Button>
        </Form>
      </Card>
    </div>
  );
}
