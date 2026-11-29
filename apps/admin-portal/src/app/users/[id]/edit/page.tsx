"use client";

import { useState, useEffect, use, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createUserApiClient,
  createBranchApiClient,
  RequirePermissionPage,
  type BranchData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { updateUserSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { SkeletonStack } from "@/components/ui/skeleton";

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequirePermissionPage permission="user:update">
      <DashboardLayout>
        <EditUserForm id={id} />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function EditUserForm({ id }: { id: string }) {
  const router = useRouter();
  const [client] = useState(() => createUserApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fullName, setFullName] = useState("");
  const [branchId, setBranchId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([client.getUser(id), branchClient.listBranches({ pageSize: 100 })]).then(
      ([u, branchRes]) => {
        if (cancelled) return;
        setFullName(u.fullName);
        setBranchId(u.branchId ?? "");
        setBranches(branchRes.items);
        setLoaded(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [client, branchClient, id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = updateUserSchema.safeParse({
      fullName,
      branchId: branchId || null,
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
      await client.updateUser(id, parsed.data);
      router.push(`/users/${id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!loaded) {
    return (
      <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
        <SkeletonStack count={3} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Edit User</h1>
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
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <FieldError id="fullName-error" message={fieldErrors.fullName} />
          </FormField>
          <FormField>
            <Label htmlFor="branchId">Branch</Label>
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
            Save changes
          </Button>
        </Form>
      </Card>
    </div>
  );
}
