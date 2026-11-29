"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createUserApiClient,
  createBranchApiClient,
  RequirePermissionPage,
  type BranchData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { inviteUserSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function InviteUserPage() {
  return (
    <RequirePermissionPage permission="user:create">
      <DashboardLayout>
        <InviteUserForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function InviteUserForm() {
  const router = useRouter();
  const [client] = useState(() => createUserApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branches, setBranches] = useState<BranchData[]>([]);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [branchId, setBranchId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    branchClient.listBranches({ pageSize: 100 }).then((res) => {
      if (!cancelled) setBranches(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [branchClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = inviteUserSchema.safeParse({ email, fullName, branchId: branchId || undefined });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const newUser = await client.inviteUser(parsed.data);
      router.push(`/users/${newUser.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not invite User.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Invite User</h1>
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
          <p className="text-sm text-neutral-600">
            An invitation email will be sent. The user sets their own password when they accept.
          </p>
          <FormField>
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <FieldError id="fullName-error" message={fieldErrors.fullName} />
          </FormField>
          <FormField>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FieldError id="email-error" message={fieldErrors.email} />
          </FormField>
          <FormField>
            <Label htmlFor="branchId">Branch (optional)</Label>
            <Select id="branchId" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">No specific Branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <FieldError id="branchId-error" message={fieldErrors.branchId} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Send Invitation
          </Button>
        </Form>
      </Card>
    </div>
  );
}
