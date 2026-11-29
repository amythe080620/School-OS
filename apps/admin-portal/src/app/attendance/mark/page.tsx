"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createAttendanceApiClient,
  createBranchApiClient,
  createAcademicSessionApiClient,
  createClassApiClient,
  createSectionApiClient,
  createSubjectApiClient,
  createStudentApiClient,
  RequirePermissionPage,
  type BranchData,
  type AcademicSessionData,
  type ClassData,
  type SectionData,
  type SubjectData,
  type StudentData,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormSection } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty-state";

export default function MarkAttendancePage() {
  return (
    <RequirePermissionPage permission="attendance:create">
      <DashboardLayout>
        <MarkAttendanceForm />
      </DashboardLayout>
    </RequirePermissionPage>
  );
}

const STATUS_OPTIONS: Array<{ value: "present" | "absent" | "late" | "excused"; label: string }> = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "late", label: "Late" },
  { value: "excused", label: "Excused" },
];

function MarkAttendanceForm() {
  const router = useRouter();
  const [client] = useState(() => createAttendanceApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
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
  const [studentClient] = useState(() =>
    createStudentApiClient(getClientEnv().NEXT_PUBLIC_APP_URL),
  );

  const [branches, setBranches] = useState<BranchData[]>([]);
  const [sessions, setSessions] = useState<AcademicSessionData[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [subjects, setSubjects] = useState<SubjectData[]>([]);
  const [roster, setRoster] = useState<StudentData[]>([]);

  const [branchId, setBranchId] = useState("");
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState<
    Record<string, "present" | "absent" | "late" | "excused">
  >({});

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

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setRoster([]);
    });
    if (!sectionId) return undefined;
    studentClient
      .listStudents({ sectionId, pageSize: 100, sortBy: "firstName", sortOrder: "asc" })
      .then((res) => {
        if (!cancelled) {
          setRoster(res.items);
          const initial: Record<string, "present" | "absent" | "late" | "excused"> = {};
          for (const s of res.items) initial[s.id] = "present";
          setStatuses(initial);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [studentClient, sectionId]);

  function setStudentStatus(studentId: string, status: "present" | "absent" | "late" | "excused") {
    setStatuses((prev) => ({ ...prev, [studentId]: status }));
  }

  function markAll(status: "present" | "absent" | "late" | "excused") {
    const next: Record<string, "present" | "absent" | "late" | "excused"> = {};
    for (const s of roster) next[s.id] = status;
    setStatuses(next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!sectionId || !subjectId || !academicSessionId || !attendanceDate) {
      setFormError("Branch, Academic Session, Class, Section, Subject, and Date are all required.");
      return;
    }
    if (roster.length === 0) {
      setFormError("This Section has no Students to mark attendance for.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await client.markAttendance({
        sectionId,
        subjectId,
        academicSessionId,
        attendanceDate,
        entries: roster.map((s) => ({ studentId: s.id, status: statuses[s.id] ?? "present" })),
      });
      router.push(`/attendance/${result.session.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not mark attendance.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title">Mark Attendance</h1>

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
          <FormSection title="Class">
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
              <Label htmlFor="attendanceDate">Date</Label>
              <Input
                id="attendanceDate"
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
              />
            </FormField>
          </FormSection>

          {roster.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold tracking-tight text-neutral-900">
                  Students ({roster.length})
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => markAll("present")}
                    className="min-h-11 rounded-lg border border-neutral-300 px-3 text-sm"
                  >
                    Mark all Present
                  </button>
                  <button
                    type="button"
                    onClick={() => markAll("absent")}
                    className="min-h-11 rounded-lg border border-neutral-300 px-3 text-sm"
                  >
                    Mark all Absent
                  </button>
                </div>
              </div>
              <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
                {roster.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm text-neutral-900">
                      {s.firstName} {s.lastName}{" "}
                      <span className="text-xs text-neutral-500">({s.admissionNumber})</span>
                    </span>
                    <div className="flex gap-1">
                      {STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setStudentStatus(s.id, opt.value)}
                          className={`min-h-11 rounded-lg px-3 text-xs font-medium ${
                            statuses[s.id] === opt.value
                              ? opt.value === "present"
                                ? "bg-green-600 text-white"
                                : opt.value === "absent"
                                  ? "bg-red-600 text-white"
                                  : "bg-brand text-white"
                              : "border border-neutral-300 text-neutral-700"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sectionId && roster.length === 0 && <EmptyState title="No Students in this Section" />}

          <Button type="submit" isLoading={isSubmitting} disabled={roster.length === 0}>
            Save Attendance
          </Button>
        </Form>
      </Card>
    </div>
  );
}
