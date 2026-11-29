"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createHomeworkApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  createClassApiClient,
  createSectionApiClient,
  createSubjectApiClient,
  RequirePermissionPage,
  type BranchData,
  type AcademicSessionData,
  type ClassData,
  type SectionData,
  type SubjectData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { createHomeworkSchema } from "@school-os/shared-validation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";

export default function CreateHomeworkPage() {
  return (
    <RequirePermissionPage permission="homework:create">
      <DashboardLayout>
        <CreateHomeworkForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

function CreateHomeworkForm() {
  const router = useRouter();
  const [client] = useState(() => createHomeworkApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [branchClient] = useState(() => createBranchApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sessionClient] = useState(() =>
    createAcademicSessionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [classClient] = useState(() => createClassApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [sectionClient] = useState(() =>
    createSectionApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );
  const [subjectClient] = useState(() =>
    createSubjectApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [subjects, setSubjects] = useState<SubjectData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedDate, setAssignedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");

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

  useEffect(() => {
    let cancelled = false;
    subjectClient.listSubjects({ pageSize: 100 }).then((res) => {
      if (!cancelled) setSubjects(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, [subjectClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = createHomeworkSchema.safeParse({
      sectionId,
      subjectId,
      academicSessionId,
      title,
      description: description || undefined,
      assignedDate,
      dueDate,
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
      const result = await client.createHomework(parsed.data);
      router.push(`/homework/${result.homework.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not assign Homework.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Assign Homework</h1>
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
            <Label htmlFor="subjectId">Subject</Label>
            <Select
              id="subjectId"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
            >
              <option value="">Select a Subject…</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <FieldError id="subjectId-error" message={fieldErrors.subjectId} />
          </FormField>
          <FormField>
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <FieldError id="title-error" message={fieldErrors.title} />
          </FormField>
          <FormField>
            <Label htmlFor="description">Description (optional)</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="min-h-24 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            />
          </FormField>
          <FormField>
            <Label htmlFor="assignedDate">Assigned date</Label>
            <Input
              id="assignedDate"
              type="date"
              value={assignedDate}
              onChange={(e) => setAssignedDate(e.target.value)}
            />
          </FormField>
          <FormField>
            <Label htmlFor="dueDate">Due date</Label>
            <Input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <FieldError id="dueDate-error" message={fieldErrors.dueDate} />
          </FormField>
          <Button type="submit" isLoading={isSubmitting}>
            Assign Homework
          </Button>
        </Form>
      </Card>
    </div>
  );
}
