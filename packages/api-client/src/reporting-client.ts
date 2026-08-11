export interface DashboardSummary {
  studentCount: number;
  teacherCount: number;
  totalInvoiced: string;
  totalCollected: string;
  outstandingInvoiceCount: number;
  announcementCount: number;
  attendanceToday: { present: number; total: number; rate: number | null };
}

export interface StudentReportRow {
  id: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  sectionId: string;
  attendancePresentCount: number;
  attendanceTotalCount: number;
  examAverageMarks: string | null;
  outstandingFeeAmount: string;
}

export interface AttendanceReportData {
  overall: { present: number; absent: number; late: number; excused: number; total: number };
  byDate: Array<{ date: string; present: number; total: number }>;
}

export interface AcademicReportData {
  exams: Array<{
    examId: string;
    examName: string;
    maxMarks: number;
    avgMarks: string;
    resultCount: number;
    passCount: number;
  }>;
  homework: { totalAssigned: number; submittedCount: number };
}

export interface FeeReportData {
  invoiceSummary: {
    totalInvoiced: string;
    paidCount: number;
    partialCount: number;
    unpaidCount: number;
  };
  paymentSummary: { totalCollected: string; paymentCount: number };
  byMethod: Array<{ method: string; total: string }>;
}

export interface TeacherReportRow {
  id: string;
  fullName: string;
  branchId: string;
  attendanceSessionsMarked: number;
  homeworkAssigned: number;
}

export interface SavedReportData {
  id: string;
  schoolId: string;
  userId: string;
  reportType: string;
  name: string;
  filters: Record<string, unknown>;
  createdAt: string;
  isDeleted: boolean;
}

export interface DashboardConfigData {
  id: string;
  schoolId: string;
  userId: string;
  name: string;
  widgetConfig: Record<string, unknown>;
  createdAt: string;
  isDeleted: boolean;
}

interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export class ReportingApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ReportingApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new ReportingApiClientError(error.code, error.message);
  }
  return json.data as T;
}

function toSearchParams(params: Record<string, string | number | undefined>): URLSearchParams {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search;
}

export function createReportingApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    getDashboard: (branchId?: string) =>
      request<DashboardSummary>(
        `${apiBaseUrl}/api/v1/reports/dashboard?${toSearchParams({ branchId })}`,
      ),

    getStudentReport: (
      params: {
        page?: number | undefined;
        pageSize?: number | undefined;
        branchId?: string | undefined;
        sectionId?: string | undefined;
        search?: string | undefined;
      } = {},
    ) =>
      request<PaginatedResponse<StudentReportRow>>(
        `${apiBaseUrl}/api/v1/reports/students?${toSearchParams(params)}`,
      ),

    getAttendanceReport: (
      params: {
        branchId?: string | undefined;
        sectionId?: string | undefined;
        fromDate?: string | undefined;
        toDate?: string | undefined;
      } = {},
    ) =>
      request<AttendanceReportData>(
        `${apiBaseUrl}/api/v1/reports/attendance?${toSearchParams(params)}`,
      ),

    getAcademicReport: (
      params: {
        branchId?: string | undefined;
        sectionId?: string | undefined;
        subjectId?: string | undefined;
      } = {},
    ) =>
      request<AcademicReportData>(
        `${apiBaseUrl}/api/v1/reports/academic?${toSearchParams(params)}`,
      ),

    getFeeReport: (
      params: {
        branchId?: string | undefined;
        fromDate?: string | undefined;
        toDate?: string | undefined;
      } = {},
    ) => request<FeeReportData>(`${apiBaseUrl}/api/v1/reports/fee?${toSearchParams(params)}`),

    getTeacherReport: (
      params: {
        page?: number | undefined;
        pageSize?: number | undefined;
        branchId?: string | undefined;
      } = {},
    ) =>
      request<PaginatedResponse<TeacherReportRow>>(
        `${apiBaseUrl}/api/v1/reports/teachers?${toSearchParams(params)}`,
      ),

    listSavedReports: () => request<SavedReportData[]>(`${apiBaseUrl}/api/v1/reports/saved`),
    saveReport: (input: { reportType: string; name: string; filters?: Record<string, unknown> }) =>
      request<SavedReportData>(`${apiBaseUrl}/api/v1/reports/saved`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    listDashboardConfigs: () =>
      request<DashboardConfigData[]>(`${apiBaseUrl}/api/v1/reports/dashboard-configs`),
    saveDashboardConfig: (input: { name: string; widgetConfig?: Record<string, unknown> }) =>
      request<DashboardConfigData>(`${apiBaseUrl}/api/v1/reports/dashboard-configs`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),
  };
}

export type ReportingApiClient = ReturnType<typeof createReportingApiClient>;
