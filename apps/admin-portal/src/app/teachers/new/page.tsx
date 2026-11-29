"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createTeacherApiClient,
  createBranchApiClient,
  RequirePermissionPage,
  type BranchData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createTeacherSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";

export default function CreateTeacherPage() {
  return (
    <RequirePermissionPage permission="teacher:create">
      <DashboardLayout>
        <CreateTeacherForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateTeacherForm() {
  const router = useRouter();
  const [teacherClient] = useState(() =>
    createTeacherApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branches, setBranches] = useState<BranchData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [teacherCode, setTeacherCode] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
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

    const parsed = createTeacherSchema.safeParse({
      branchId,
      teacherCode,
      employeeId,
      fullName,
      gender: gender || undefined,
      mobileNumber: mobileNumber || undefined,
      email: email || undefined,
      designation: designation || undefined,
      department: department || undefined,
      joiningDate: joiningDate || undefined,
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
      const newTeacher = await teacherClient.createTeacher(parsed.data);
      router.push(`/teachers/${newTeacher.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Teacher.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Teacher</h1>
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
          <FormSection title="Assignment">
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
          </FormSection>

          <FormSection title="Identity">
            <FormField>
              <Label htmlFor="teacherCode">Teacher code</Label>
              <Input
                id="teacherCode"
                value={teacherCode}
                onChange={(e) => setTeacherCode(e.target.value.toUpperCase())}
              />
              <FieldError id="teacherCode-error" message={fieldErrors.teacherCode} />
            </FormField>
            <FormField>
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input
                id="employeeId"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
              />
              <FieldError id="employeeId-error" message={fieldErrors.employeeId} />
            </FormField>
            <FormField>
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <FieldError id="fullName-error" message={fieldErrors.fullName} />
            </FormField>
            <FormField>
              <Label htmlFor="gender">Gender</Label>
              <Select id="gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </Select>
            </FormField>
          </FormSection>

          <FormSection title="Contact">
            <FormField>
              <Label htmlFor="mobileNumber">Mobile number</Label>
              <Input
                id="mobileNumber"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
              />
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
          </FormSection>

          <FormSection title="Employment">
            <FormField>
              <Label htmlFor="designation">Designation</Label>
              <Input
                id="designation"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="joiningDate">Joining date</Label>
              <Input
                id="joiningDate"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
              />
            </FormField>
          </FormSection>

          <Button type="submit" isLoading={isSubmitting}>
            Create Teacher
          </Button>
        </Form>
      </Card>
    </div>
  );
}
