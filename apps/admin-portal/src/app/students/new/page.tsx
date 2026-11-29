"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createStudentApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  createClassApiClient,
  createSectionApiClient,
  RequirePermissionPage,
  type BranchData,
  type AcademicSessionData,
  type ClassData,
  type SectionData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createStudentSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";

export default function CreateStudentPage() {
  return (
    <RequirePermissionPage permission="student:create">
      <DashboardLayout>
        <AdmissionForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function AdmissionForm() {
  const router = useRouter();
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [classClient] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sectionClient] = useState(() =>
    createSectionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [sections, setSections] = useState<SectionData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [guardianMobile, setGuardianMobile] = useState("");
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

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setClassId("");
        setSectionId("");
      }
    });
    if (!branchId) {
      Promise.resolve().then(() => {
        if (!cancelled) setClasses([]);
      });
      return undefined;
    }
    classClient
      .listClasses({ branchId, academicSessionId: academicSessionId || undefined, pageSize: 100 })
      .then((res) => {
        if (!cancelled) setClasses(res.items);
      });
    return () => {
      cancelled = true;
    };
  }, [classClient, branchId, academicSessionId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setSectionId("");
    });
    if (!classId) {
      Promise.resolve().then(() => {
        if (!cancelled) setSections([]);
      });
      return undefined;
    }
    sectionClient.listSections({ classId, pageSize: 100 }).then((res) => {
      if (!cancelled) setSections(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [sectionClient, classId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createStudentSchema.safeParse({
      branchId,
      academicSessionId,
      classId,
      sectionId,
      rollNumber: rollNumber || undefined,
      firstName,
      lastName,
      gender: gender || undefined,
      dateOfBirth: dateOfBirth || undefined,
      guardianName: guardianName || undefined,
      guardianRelation: guardianRelation || undefined,
      guardianMobile: guardianMobile || undefined,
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
      const newStudent = await studentClient.createStudent(parsed.data);
      router.push(`/students/${newStudent.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create Admission.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">New Admission</h1>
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
          <FormSection title="Placement">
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
              <Label htmlFor="classId">Class</Label>
              <Select
                id="classId"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                required
                disabled={!branchId}
              >
                <option value="">Select a Class…</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <FieldError id="classId-error" message={fieldErrors.classId} />
            </FormField>
            <FormField>
              <Label htmlFor="sectionId">Section</Label>
              <Select
                id="sectionId"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                required
                disabled={!classId}
              >
                <option value="">Select a Section…</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <FieldError id="sectionId-error" message={fieldErrors.sectionId} />
            </FormField>
            <FormField>
              <Label htmlFor="rollNumber">Roll number (optional)</Label>
              <Input
                id="rollNumber"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />
              <FieldError id="rollNumber-error" message={fieldErrors.rollNumber} />
            </FormField>
          </FormSection>

          <FormSection title="Student">
            <FormField>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <FieldError id="firstName-error" message={fieldErrors.firstName} />
            </FormField>
            <FormField>
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              <FieldError id="lastName-error" message={fieldErrors.lastName} />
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
            <FormField>
              <Label htmlFor="dateOfBirth">Date of birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
              <FieldError id="dateOfBirth-error" message={fieldErrors.dateOfBirth} />
            </FormField>
          </FormSection>

          <FormSection title="Guardian">
            <FormField>
              <Label htmlFor="guardianName">Guardian name</Label>
              <Input
                id="guardianName"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="guardianRelation">Relation</Label>
              <Input
                id="guardianRelation"
                placeholder="Mother, Father, Guardian…"
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value)}
              />
            </FormField>
            <FormField>
              <Label htmlFor="guardianMobile">Guardian mobile</Label>
              <Input
                id="guardianMobile"
                value={guardianMobile}
                onChange={(e) => setGuardianMobile(e.target.value)}
              />
            </FormField>
          </FormSection>

          <Button type="submit" isLoading={isSubmitting}>
            Create Admission
          </Button>
        </Form>
      </Card>
    </div>
  );
}
