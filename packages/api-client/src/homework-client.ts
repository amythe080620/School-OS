export interface HomeworkData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string | null;
  title: string;
  description: string | null;
  assignedDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface HomeworkSubmissionData {
  id: string;
  homeworkId: string;
  studentId: string;
  status: "pending" | "submitted" | "late" | "graded";
  submittedAt: string | null;
  marksObtained: number | null;
  feedback: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudentHomeworkSubmissionEntry extends HomeworkSubmissionData {
  title: string;
  dueDate: string;
}

export interface HomeworkListResponse {
  items: HomeworkData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListHomeworkParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  sectionId?: string | undefined;
  subjectId?: string | undefined;
  branchId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "dueDate" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class HomeworkApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "HomeworkApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new HomeworkApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createHomeworkApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listHomework: (params: ListHomeworkParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<HomeworkListResponse>(`${apiBaseUrl}/api/v1/homework?${search.toString()}`);
    },

    getHomework: (id: string) => request<HomeworkData>(`${apiBaseUrl}/api/v1/homework/${id}`),

    createHomework: (input: Record<string, unknown>) =>
      request<{ homework: HomeworkData; submissionCount: number }>(
        `${apiBaseUrl}/api/v1/homework`,
        {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify(input),
        },
      ),

    updateHomework: (id: string, input: Record<string, unknown>) =>
      request<HomeworkData>(`${apiBaseUrl}/api/v1/homework/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveHomework: (id: string) =>
      request<HomeworkData>(`${apiBaseUrl}/api/v1/homework/${id}/archive`, { method: "POST" }),

    restoreHomework: (id: string) =>
      request<HomeworkData>(`${apiBaseUrl}/api/v1/homework/${id}/restore`, { method: "POST" }),

    getSubmissions: (id: string) =>
      request<HomeworkSubmissionData[]>(`${apiBaseUrl}/api/v1/homework/${id}/submissions`),

    updateSubmission: (
      id: string,
      input: { status?: string; marksObtained?: number; feedback?: string },
    ) =>
      request<HomeworkSubmissionData>(`${apiBaseUrl}/api/v1/homework/submissions/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    getStudentSubmissions: (studentId: string) =>
      request<StudentHomeworkSubmissionEntry[]>(
        `${apiBaseUrl}/api/v1/homework/students/${studentId}/submissions`,
      ),
  };
}

export type HomeworkApiClient = ReturnType<typeof createHomeworkApiClient>;
