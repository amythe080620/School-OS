export interface AttendanceSessionData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string | null;
  attendanceDate: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface AttendanceRecordData {
  id: string;
  attendanceSessionId: string;
  studentId: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceStudentHistoryEntry extends AttendanceRecordData {
  attendanceDate: string;
  subjectId: string;
  sectionId: string;
}

export interface AttendanceSessionListResponse {
  items: AttendanceSessionData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListAttendanceSessionsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  sectionId?: string | undefined;
  subjectId?: string | undefined;
  branchId?: string | undefined;
  fromDate?: string | undefined;
  toDate?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "attendanceDate" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface MarkAttendanceEntryInput {
  studentId: string;
  status: "present" | "absent" | "late" | "excused";
  remarks?: string | undefined;
}

export class AttendanceApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AttendanceApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new AttendanceApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createAttendanceApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listSessions: (params: ListAttendanceSessionsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<AttendanceSessionListResponse>(
        `${apiBaseUrl}/api/v1/attendance/sessions?${search.toString()}`,
      );
    },

    getSession: (id: string) =>
      request<{ session: AttendanceSessionData; records: AttendanceRecordData[] }>(
        `${apiBaseUrl}/api/v1/attendance/sessions/${id}`,
      ),

    markAttendance: (input: {
      sectionId: string;
      subjectId: string;
      academicSessionId: string;
      teacherId?: string;
      attendanceDate: string;
      entries: MarkAttendanceEntryInput[];
    }) =>
      request<{ session: AttendanceSessionData; records: AttendanceRecordData[] }>(
        `${apiBaseUrl}/api/v1/attendance/sessions`,
        { method: "POST", headers: jsonHeaders, body: JSON.stringify(input) },
      ),

    archiveSession: (id: string) =>
      request<AttendanceSessionData>(`${apiBaseUrl}/api/v1/attendance/sessions/${id}/archive`, {
        method: "POST",
      }),

    restoreSession: (id: string) =>
      request<AttendanceSessionData>(`${apiBaseUrl}/api/v1/attendance/sessions/${id}/restore`, {
        method: "POST",
      }),

    updateRecord: (id: string, input: { status?: string; remarks?: string }) =>
      request<AttendanceRecordData>(`${apiBaseUrl}/api/v1/attendance/records/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    getStudentHistory: (studentId: string, fromDate?: string, toDate?: string) => {
      const search = new URLSearchParams();
      if (fromDate) search.set("fromDate", fromDate);
      if (toDate) search.set("toDate", toDate);
      return request<AttendanceStudentHistoryEntry[]>(
        `${apiBaseUrl}/api/v1/attendance/students/${studentId}/history?${search.toString()}`,
      );
    },
  };
}

export type AttendanceApiClient = ReturnType<typeof createAttendanceApiClient>;
