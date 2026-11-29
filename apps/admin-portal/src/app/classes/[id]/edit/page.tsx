"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClassApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateClassSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="class:update">
      <DashboardLayout>
        <EditClassForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function EditClassForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState({ name: "", code: "", displayOrder: "0", capacity: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getClass(id).then((schoolClass) => {
      if (cancelled) return;
      setFields({
        name: schoolClass.name,
        code: schoolClass.code,
        displayOrder: String(schoolClass.displayOrder),
        capacity: schoolClass.capacity ? String(schoolClass.capacity) : "",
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

    const parsed = updateClassSchema.safeParse({
      name: fields.name,
      code: fields.code,
      displayOrder: fields.displayOrder,
      capacity: fields.capacity || undefined,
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
      await client.updateClass(id, parsed.data);
      router.push(`/classes/${id}`);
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
      <h1 className="page-title mb-6">Edit Class</h1>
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
            <Label htmlFor="name">Class name</Label>
            <Input id="name" value={fields.name} onChange={(e) => set("name", e.target.value)} />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Class code</Label>
            <Input
              id="code"
              value={fields.code}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
            />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="displayOrder">Display order</Label>
            <Input
              id="displayOrder"
              type="number"
              min={0}
              value={fields.displayOrder}
              onChange={(e) => set("displayOrder", e.target.value)}
            />
            <FieldError id="displayOrder-error" message={fieldErrors.displayOrder} />
          </FormField>
          <FormField>
            <Label htmlFor="capacity">Capacity (optional)</Label>
            <Input
              id="capacity"
              type="number"
              min={1}
              value={fields.capacity}
              onChange={(e) => set("capacity", e.target.value)}
            />
            <FieldError id="capacity-error" message={fieldErrors.capacity} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Save changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}
