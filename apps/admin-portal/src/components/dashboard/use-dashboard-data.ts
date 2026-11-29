"use client";

import { useEffect, useState } from "react";
import {
  createAcademicSessionApiClient,
  createBranchApiClient,
  createClassApiClient,
  createParentApiClient,
  createReportingApiClient,
  createSchoolApiClient,
  createSectionApiClient,
  createStudentApiClient,
  createSubjectApiClient,
  createTeacherApiClient,
  type DashboardSummary,
} from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";

/**
 * Dashboard data: the real Management Dashboard summary (school-scoped
 * users; null for a platform-wide Super Admin) plus record totals from
 * each module's own list endpoint (pageSize 1 - only `total` is used).
 * Every source is independent: one failing (e.g. no permission) shows
 * "—" for that figure instead of breaking the dashboard.
 */
export interface DashboardCounts {
  schools: number | null;
  branches: number | null;
  sessions: number | null;
  classes: number | null;
  sections: number | null;
  subjects: number | null;
  teachers: number | null;
  students: number | null;
  parents: number | null;
}

export interface DashboardData {
  isLoading: boolean;
  counts: DashboardCounts;
  summary: DashboardSummary | null;
}

const EMPTY_COUNTS: DashboardCounts = {
  schools: null,
  branches: null,
  sessions: null,
  classes: null,
  sections: null,
  subjects: null,
  teachers: null,
  students: null,
  parents: null,
};

async function totalOf(promise: Promise<{ total: number }>): Promise<number | null> {
  try {
    return (await promise).total;
  } catch {
    return null;
  }
}

export function useDashboardData(): DashboardData {
  const [data, setData] = useState<DashboardData>({
    isLoading: true,
    counts: EMPTY_COUNTS,
    summary: null,
  });

  useEffect(() => {
    let cancelled = false;
    const base = getClientEnv().NEXT_PUBLIC_APP_URL;
    const one = { page: 1, pageSize: 1 };

    async function load() {
      const [
        schools,
        branches,
        sessions,
        classes,
        sections,
        subjects,
        teachers,
        students,
        parents,
        summary,
      ] = await Promise.all([
        totalOf(createSchoolApiClient(base).listSchools(one)),
        totalOf(createBranchApiClient(base).listBranches(one)),
        totalOf(createAcademicSessionApiClient(base).listSessions(one)),
        totalOf(createClassApiClient(base).listClasses(one)),
        totalOf(createSectionApiClient(base).listSections(one)),
        totalOf(createSubjectApiClient(base).listSubjects(one)),
        totalOf(createTeacherApiClient(base).listTeachers(one)),
        totalOf(createStudentApiClient(base).listStudents(one)),
        totalOf(createParentApiClient(base).listParents(one)),
        createReportingApiClient(base)
          .getDashboard()
          .catch(() => null),
      ]);

      if (cancelled) return;
      setData({
        isLoading: false,
        counts: {
          schools,
          branches,
          sessions,
          classes,
          sections,
          subjects,
          teachers,
          students,
          parents,
        },
        summary: summary ?? null,
      });
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}
