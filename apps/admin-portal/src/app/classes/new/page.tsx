"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createClassApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  RequirePermissionPage,
  type BranchData,
  type AcademicSessionData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createClassSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateClassPage() {
  return (
    <RequirePermissionPage permission="class:create">
      <DashboardLayout>
        <CreateClassForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateClassForm() {
  const router = useRouter();
  const [classClient] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [capacity, setCapacity] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      branchClient.listBranches({ pageSize: 100 }),
      sessionClient.listSessions({ pageSize: 100 }),
    ]).then(([branchRes, sessionRes]) => {
      if (cancelled) return;
      setBranches(branchRes.items);
      setSessions(sessionRes.items);
    });
    return () => {
      cancelled = true;
    };
  }, [branchClient, sessionClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createClassSchema.safeParse({
      branchId,
      academicSessionId,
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
      const schoolClass = await classClient.createClass(parsed.data);
      router.push(`/classes/${schoolClass.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Class.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Class</h1>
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
            <Label htmlFor="branchId">Branch</Label>
            <Select
              id="branchId"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              required
            >
              <option value="">Select a Branch…</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <FieldError id="branchId-error" message={fieldErrors.branchId} />
          </FormField>
          <FormField>
            <Label htmlFor="academicSessionId">Academic Session</Label>
            <Select
              id="academicSessionId"
              value={academicSessionId}
              onChange={(e) => setAcademicSessionId(e.target.value)}
              required
            >
              <option value="">Select an Academic Session…</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <FieldError id="session-error" message={fieldErrors.academicSessionId} />
          </FormField>
          <FormField>
            <Label htmlFor="name">Class name</Label>
            <Input
              id="name"
              placeholder="Grade 5"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <FieldError id="name-error" message={fieldErrors.name} />
          </FormField>
          <FormField>
            <Label htmlFor="code">Class code</Label>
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
            Create Class
          </Button>
        </Form>
      </Card>
    </div>
  );
}
