import {
  getDashboardCounts,
  getTodayAttendanceRate,
  getStudentReportRows,
  getAttendanceReportAggregate,
  getAcademicReportAggregate,
  getFeeReportAggregate,
  getTeacherReportRows,
} from "../repositories/reporting-repository";
import {
  listSavedReportsForUser,
  insertSavedReport,
  listDashboardConfigsForUser,
  insertDashboardConfig,
} from "../repositories/saved-report-repository";
import type {
  DashboardSummaryQuery,
  StudentReportQuery,
  AttendanceReportQuery,
  AcademicReportQuery,
  FeeReportQuery,
  TeacherReportQuery,
  CreateSavedReportRequest,
  CreateDashboardConfigRequest,
} from "@school-os/shared-validation";

/**
 * Reporting Service (Phase 6). Every function below resolves the
 * EFFECTIVE branch scope from the caller's own tenant context - a
 * Branch-scoped caller (Branch Head) can never widen their view via a
 * query-string branchId for another Branch, and a School-scoped caller
 * can filter to any Branch within their own School but never another
 * School's data. This is the concrete implementation of this phase's
 * Acceptance Criteria: "Reports and dashboards never surface data
 * outside the requesting user's authorized tenant/branch scope."
 *
 * No business calculations happen in the frontend - every aggregate
 * (counts, sums, averages, pass rates) is computed by the Repository's
 * SQL.
 */

export class ReportingAccessError extends Error {
  constructor() {
    super("You do not have access to reports for that Branch.");
    this.name = "ReportingAccessError";
  }
}

function resolveEffectiveBranchId(
  requestedBranchId: string | undefined,
  callerBranchId: string | null,
): string | undefined {
  if (callerBranchId) {
    if (requestedBranchId && requestedBranchId !== callerBranchId) {
      throw new ReportingAccessError();
    }
    return callerBranchId;
  }
  return requestedBranchId;
}

export async function getManagementDashboard(
  query: DashboardSummaryQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId) return null;
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);

  const today = new Date().toISOString().slice(0, 10);
  const [counts, attendanceToday] = await Promise.all([
    getDashboardCounts(callerSchoolId, branchId),
    getTodayAttendanceRate(callerSchoolId, branchId, today),
  ]);

  return {
    ...counts,
    attendanceToday: {
      present: attendanceToday.present,
      total: attendanceToday.total,
      rate:
        attendanceToday.total > 0
          ? Math.round((attendanceToday.present / attendanceToday.total) * 100)
          : null,
    },
  };
}

export async function getStudentReport(
  query: StudentReportQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId) return { rows: [], total: 0 };
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);
  return getStudentReportRows(
    callerSchoolId,
    branchId,
    query.sectionId,
    query.search,
    query.page,
    query.pageSize,
  );
}

export async function getAttendanceReport(
  query: AttendanceReportQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId)
    return { overall: { present: 0, absent: 0, late: 0, excused: 0, total: 0 }, byDate: [] };
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);
  return getAttendanceReportAggregate(
    callerSchoolId,
    branchId,
    query.sectionId,
    query.fromDate,
    query.toDate,
  );
}

export async function getAcademicReport(
  query: AcademicReportQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId) return { exams: [], homework: { totalAssigned: 0, submittedCount: 0 } };
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);
  return getAcademicReportAggregate(callerSchoolId, branchId, query.sectionId, query.subjectId);
}

export async function getFeeReport(
  query: FeeReportQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId) {
    return {
      invoiceSummary: { totalInvoiced: "0", paidCount: 0, partialCount: 0, unpaidCount: 0 },
      paymentSummary: { totalCollected: "0", paymentCount: 0 },
      byMethod: [],
    };
  }
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);
  return getFeeReportAggregate(callerSchoolId, branchId, query.fromDate, query.toDate);
}

export async function getTeacherReport(
  query: TeacherReportQuery,
  callerSchoolId: string | null,
  callerBranchId: string | null,
  _callerIsSuperAdmin: boolean,
) {
  if (!callerSchoolId) return { rows: [], total: 0 };
  const branchId = resolveEffectiveBranchId(query.branchId, callerBranchId);
  return getTeacherReportRows(callerSchoolId, branchId, query.page, query.pageSize);
}

// --- Saved Reports / Dashboard Configs ---

export async function listMySavedReports(callerSchoolId: string | null, callerUserId: string) {
  if (!callerSchoolId) return [];
  return listSavedReportsForUser(callerSchoolId, callerUserId);
}

export async function saveReport(
  input: CreateSavedReportRequest,
  callerSchoolId: string | null,
  callerUserId: string,
) {
  if (!callerSchoolId) throw new ReportingAccessError();
  return insertSavedReport({
    schoolId: callerSchoolId,
    userId: callerUserId,
    reportType: input.reportType,
    name: input.name,
    filters: input.filters,
  });
}

export async function listMyDashboardConfigs(callerSchoolId: string | null, callerUserId: string) {
  if (!callerSchoolId) return [];
  return listDashboardConfigsForUser(callerSchoolId, callerUserId);
}

export async function saveDashboardConfig(
  input: CreateDashboardConfigRequest,
  callerSchoolId: string | null,
  callerUserId: string,
) {
  if (!callerSchoolId) throw new ReportingAccessError();
  return insertDashboardConfig({
    schoolId: callerSchoolId,
    userId: callerUserId,
    name: input.name,
    widgetConfig: input.widgetConfig,
  });
}
