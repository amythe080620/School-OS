"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createBranchApiClient,
  createSchoolApiClient,
  RequirePermissionPage,
  useAuth,
  type SchoolData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createBranchSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateBranchPage() {
  return (
    <RequirePermissionPage permission="branch:create">
      <DashboardLayout>
        <CreateBranchForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateBranchForm() {
  const router = useRouter();
  const { state } = useAuth();
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [schoolClient] = useState(() => createSchoolApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [schools, setSchools] = useState<SchoolData[]>([]);
  const isSuperAdmin = state.status === "authenticated" && state.session.isSuperAdmin;

  const [schoolId, setSchoolId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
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

    const parsed = createBranchSchema.safeParse({ schoolId: effectiveSchoolId, name, code });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const branch = await branchClient.createBranch(parsed.data);
      router.push(`/branches/${branch.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Branch.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Branch</h1>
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
            <Label htmlFor="name">Branch name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Branch code</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              aria-invalid={Boolean(fieldErrors.code)}
            />
            <FieldError id="code-error" message={fieldErrors.code} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Create Branch
          </Button>
        </Form>
      </Card>
    </div>
  );
}
