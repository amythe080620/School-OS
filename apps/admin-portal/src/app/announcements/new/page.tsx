"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAnnouncementApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createAnnouncementSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

const ROLE_OPTIONS = [
  { value: "school_owner", label: "School Owner" },
  { value: "school_administrator", label: "School Administrator" },
  { value: "branch_head", label: "Branch Head" },
  { value: "teacher", label: "Teacher" },
  { value: "non_teaching_staff", label: "Non-Teaching Staff" },
  { value: "student", label: "Student" },
  { value: "parent", label: "Parent" },
];

export default function CreateAnnouncementPage() {
  return (
    <RequirePermissionPage permission="announcement:create">
      <DashboardLayout>
        <CreateAnnouncementForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateAnnouncementForm() {
  const router = useRouter();
  const [client] = useState(() => createAnnouncementApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audienceRoles, setAudienceRoles] = useState<string[]>(["teacher"]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleRole(role: string) {
    setAudienceRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createAnnouncementSchema.safeParse({ title, body, audienceRoles });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const newAnnouncement = await client.createAnnouncement(parsed.data);
      router.push(`/announcements/${newAnnouncement.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not post Announcement.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Announcement</h1>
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
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <FieldError id="title-error" message={fieldErrors.title} />
          </FormField>
          <FormField>
            <Label htmlFor="body">Message</Label>
            <textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              className="min-h-32 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
            <FieldError id="body-error" message={fieldErrors.body} />
          </FormField>
          <FormField>
            <Label htmlFor="audienceRoles">Audience</Label>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleRole(opt.value)}
                  className={`min-h-11 rounded-full px-3 text-sm ${
                    audienceRoles.includes(opt.value)
                      ? "bg-brand text-white"
                      : "border border-neutral-300 text-neutral-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <FieldError id="audienceRoles-error" message={fieldErrors.audienceRoles} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Post Announcement
          </Button>
        </Form>
      </Card>
    </div>
  );
}
