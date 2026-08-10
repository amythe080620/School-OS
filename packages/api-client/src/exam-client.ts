export interface ExamData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  name: string;
  examType: "unit_test" | "mid_term" | "final" | "quiz" | "other";
  examDate: string;
  maxMarks: number;
  passingMarks: number | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface ExamResultData {
  id: string;
  examId: string;
  studentId: string;
  marksObtained: number | null;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudentExamResultEntry extends ExamResultData {
  examName: string;
  examDate: string;
  maxMarks: number;
}

export interface ExamListResponse {
  items: ExamData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListExamsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  sectionId?: string | undefined;
  subjectId?: string | undefined;
  branchId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "examDate" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class ExamApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ExamApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new ExamApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createExamApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listExams: (params: ListExamsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<ExamListResponse>(`${apiBaseUrl}/api/v1/exams?${search.toString()}`);
    },

    getExam: (id: string) => request<ExamData>(`${apiBaseUrl}/api/v1/exams/${id}`),

    createExam: (input: Record<string, unknown>) =>
      request<ExamData>(`${apiBaseUrl}/api/v1/exams`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateExam: (id: string, input: Record<string, unknown>) =>
      request<ExamData>(`${apiBaseUrl}/api/v1/exams/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveExam: (id: string) =>
      request<ExamData>(`${apiBaseUrl}/api/v1/exams/${id}/archive`, { method: "POST" }),

    restoreExam: (id: string) =>
      request<ExamData>(`${apiBaseUrl}/api/v1/exams/${id}/restore`, { method: "POST" }),

    getExamResults: (id: string) =>
      request<ExamResultData[]>(`${apiBaseUrl}/api/v1/exams/${id}/results`),

    recordExamResults: (
      id: string,
      entries: Array<{ studentId: string; marksObtained?: number; remarks?: string }>,
    ) =>
      request<ExamResultData[]>(`${apiBaseUrl}/api/v1/exams/${id}/results`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ entries }),
      }),

    getStudentResults: (studentId: string) =>
      request<StudentExamResultEntry[]>(`${apiBaseUrl}/api/v1/exams/students/${studentId}/results`),
  };
}

export type ExamApiClient = ReturnType<typeof createExamApiClient>;
