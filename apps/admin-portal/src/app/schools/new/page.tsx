"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSchoolApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createSchoolSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateSchoolPage() {
  return (
    <RequirePermissionPage permission="school:create">
      <DashboardLayout>
        <CreateSchoolForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function CreateSchoolForm() {
  const router = useRouter();
  const [client] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createSchoolSchema.safeParse({ name, slug });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const school = await client.createSchool(parsed.data);
      router.push(`/schools/${school.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create School.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New School</h1>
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
            <Label htmlFor="name">School name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value));
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={fieldErrors.slug ? "slug-error" : undefined}
            />
            <FieldError id="slug-error" message={fieldErrors.slug} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Create School
          </Button>
        </Form>
      </Card>
    </div>
  );
}
