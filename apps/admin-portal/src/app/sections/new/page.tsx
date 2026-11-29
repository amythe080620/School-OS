"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createSectionApiClient,
  createClassApiClient,
  RequirePermissionPage,
  type ClassData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createSectionSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateSectionPage() {
  return (
    <RequirePermissionPage permission="section:create">
      <DashboardLayout>
        <CreateSectionForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateSectionForm() {
  const router = useRouter();
  const [sectionClient] = useState(() =>
    createSectionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [classClient] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [classes, setClasses] = useState<ClassData[]>([]);

  const [classId, setClassId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [capacity, setCapacity] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    classClient.listClasses({ pageSize: 100 }).then((res) => {
      if (!cancelled) setClasses(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [classClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createSectionSchema.safeParse({
      classId,
      name,
      code,
      capacity: capacity || undefined,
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
      const newSection = await sectionClient.createSection(parsed.data);
      router.push(`/sections/${newSection.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Section.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Section</h1>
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
            <Label htmlFor="classId">Class</Label>
            <Select
              id="classId"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              required
            >
              <option value="">Select a Class…</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <FieldError id="classId-error" message={fieldErrors.classId} />
          </FormField>
          <FormField>
            <Label htmlFor="name">Section name</Label>
            <Input
              id="name"
              placeholder="Section A"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Section code</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="capacity">Capacity (optional)</Label>
            <Input
              id="capacity"
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
            <FieldError id="capacity-error" message={fieldErrors.capacity} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Create Section
          </Button>
        </Form>
      </Card>
    </div>
  );
}
