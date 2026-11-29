"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createAcademicSessionApiClient,
  createSchoolApiClient,
  RequirePermissionPage,
  useAuth,
  type SchoolData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createAcademicSessionSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateAcademicSessionPage() {
  return (
    <RequirePermissionPage permission="academic_session:create">
      <DashboardLayout>
        <CreateSessionForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateSessionForm() {
  const router = useRouter();
  const { state } = useAuth();
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [schoolClient] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const isSuperAdmin = state.status === "authenticated" && state.session.isSuperAdmin;

  const [schoolId, setSchoolId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nonSuperAdminSchoolId =
    !isSuperAdmin && state.status === "authenticated" ? state.session.schoolId : null;
  const effectiveSchoolId = isSuperAdmin ? schoolId : (nonSuperAdminSchoolId ?? "");

  useEffect(() => {
    if (isSuperAdmin) {
      let cancelled = false;
      schoolClient.listSchools({ pageSize: 100 }).then((res) => {
        if (!cancelled) setSchools(res.items);
      });
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [isSuperAdmin, schoolClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createAcademicSessionSchema.safeParse({
      schoolId: effectiveSchoolId,
      name,
      code,
      startDate,
      endDate,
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
      const session = await sessionClient.createSession(parsed.data);
      router.push(`/academic-sessions/${session.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Academic Session.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Academic Session</h1>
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
          {isSuperAdmin && (
            <FormField>
              <Label htmlFor="schoolId">School</Label>
              <Select
                id="schoolId"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                required
              >
                <option value="">Select a School…</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <FieldError id="schoolId-error" message={fieldErrors.schoolId} />
            </FormField>
          )}
          <FormField>
            <Label htmlFor="name">Session name</Label>
            <Input
              id="name"
              placeholder="2026–2027"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Session code</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <FormField>
            <Label htmlFor="startDate">Start date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <FieldError id="startDate-error" message={fieldErrors.startDate} />
          </FormField>
          <FormField>
            <Label htmlFor="endDate">End date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <FieldError id="endDate-error" message={fieldErrors.endDate} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Create Session
          </Button>
        </Form>
      </Card>
    </div>
  );
}
