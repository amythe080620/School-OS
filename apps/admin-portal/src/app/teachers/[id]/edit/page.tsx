"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createTeacherApiClient, RequirePermissionPage } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateTeacherSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditTeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="teacher:update">
      <DashboardLayout>
        <EditTeacherForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const EMPTY_FIELDS = {
  teacherCode: "",
  employeeId: "",
  fullName: "",
  mobileNumber: "",
  email: "",
  designation: "",
  department: "",
  qualification: "",
  joiningDate: "",
};

function EditTeacherForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createTeacherApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [loaded, setLoaded] = useState(false);
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    client.getTeacher(id).then((teacher) => {
      if (cancelled) return;
      setFields({
        teacherCode: teacher.teacherCode,
        employeeId: teacher.employeeId,
        fullName: teacher.fullName,
        mobileNumber: teacher.mobileNumber ?? "",
        email: teacher.email ?? "",
        designation: teacher.designation ?? "",
        department: teacher.department ?? "",
        qualification: teacher.qualification ?? "",
        joiningDate: teacher.joiningDate ?? "",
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
    const parsed = updateTeacherSchema.safeParse(cleaned);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await client.updateTeacher(id, parsed.data);
      router.push(`/teachers/${id}`);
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
      <h1 className="page-title mb-6">Edit Teacher</h1>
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
              <Label htmlFor="teacherCode">Teacher code</Label>
              <Input
                id="teacherCode"
                value={fields.teacherCode}
                onChange={(e) => set("teacherCode", e.target.value.toUpperCase())}
              />
              <FieldError id="teacherCode-error" message={fieldErrors.teacherCode} />
            </FormField>
            <FormField>
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input
                id="employeeId"
                value={fields.employeeId}
                onChange={(e) => set("employeeId", e.target.value)}
              />
              <FieldError id="employeeId-error" message={fieldErrors.employeeId} />
            </FormField>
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

          <FormSection title="Employment">
            <FormField>
              <Label htmlFor="designation">Designation</Label>
              <Input
                id="designation"
                value={fields.designation}
                onChange={(e) => set("designation", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={fields.department}
                onChange={(e) => set("department", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="qualification">Qualification</Label>
              <Input
                id="qualification"
                value={fields.qualification}
                onChange={(e) => set("qualification", e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="joiningDate">Joining date</Label>
              <Input
                id="joiningDate"
                type="date"
                value={fields.joiningDate}
                onChange={(e) => set("joiningDate", e.target.value)}
              />
              <FieldError id="joiningDate-error" message={fieldErrors.joiningDate} />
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
