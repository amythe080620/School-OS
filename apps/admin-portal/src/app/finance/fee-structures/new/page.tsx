"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createFinanceApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  RequirePermissionPage,
  type BranchData,
  type AcademicSessionData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createFeeStructureSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateFeeStructurePage() {
  return (
    <RequirePermissionPage permission="fee:create">
      <DashboardLayout>
        <CreateFeeStructureForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

interface ItemDraft {
  categoryName: string;
  amount: string;
}

function CreateFeeStructureForm() {
  const router = useRouter();
  const [client] = useState(() => createFinanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([{ categoryName: "Tuition", amount: "" }]);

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

  function updateItem(index: number, patch: Partial<ItemDraft>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, { categoryName: "", amount: "" }]);
  }
  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const totalAmount = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createFeeStructureSchema.safeParse({
      branchId: branchId || undefined,
      academicSessionId,
      name,
      description: description || undefined,
      items: items.map((it) => ({ categoryName: it.categoryName, amount: it.amount })),
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues)
        errors[String(issue.path[issue.path.length - 1])] = issue.message;
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const result = await client.createFeeStructure(parsed.data);
      router.push(`/finance/fee-structures/${result.structure.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Fee Structure.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Fee Structure</h1>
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
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Grade 5 Fees 2025-26"
            />
            <FieldError id="name-error" message={fieldErrors.name} />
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
          </FormField>
          <FormField>
            <Label htmlFor="branchId">Branch (optional — School-wide if left blank)</Label>
            <Select id="branchId" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">School-wide</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField>
            <Label htmlFor="description">Description (optional)</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="space-y-3">
            <Label htmlFor="items">Fee Categories</Label>
            {items.map((item, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  aria-label={`Category ${index + 1} name`}
                  value={item.categoryName}
                  onChange={(e) => updateItem(index, { categoryName: e.target.value })}
                  placeholder="Category name"
                  className="flex-1"
                />
                <Input
                  aria-label={`Category ${index + 1} amount`}
                  type="number"
                  value={item.amount}
                  onChange={(e) => updateItem(index, { amount: e.target.value })}
                  placeholder="Amount"
                  className="w-28"
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="min-h-11 min-w-11 rounded-lg border border-neutral-300 text-neutral-600"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addItem}
              className="min-h-11 text-sm text-blue-700 underline"
            >
              + Add another category
            </button>
            <FieldError id="items-error" message={fieldErrors.items} />
            <p className="text-sm font-medium text-neutral-700">Total: {totalAmount.toFixed(2)}</p>
          </div>

          <Button type="submit" isLoading={isSubmitting}>
            Create Fee Structure
          </Button>
        </Form>
      </Card>
    </div>
  );
}
