export interface SubjectData {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  type: "core" | "elective";
  displayOrder: number;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface SubjectAvailabilityData {
  id: string;
  subjectId: string;
  branchId: string;
  academicSessionId: string;
  createdAt: string;
}

export interface SubjectListResponse {
  items: SubjectData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListSubjectsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  type?: string | undefined;
  branchId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "displayOrder" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class SubjectApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "SubjectApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new SubjectApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createSubjectApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listSubjects: (params: ListSubjectsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<SubjectListResponse>(`${apiBaseUrl}/api/v1/subjects?${search.toString()}`);
    },

    getSubject: (id: string) => request<SubjectData>(`${apiBaseUrl}/api/v1/subjects/${id}`),

    createSubject: (input: Record<string, unknown>) =>
      request<SubjectData>(`${apiBaseUrl}/api/v1/subjects`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateSubject: (id: string, input: Record<string, unknown>) =>
      request<SubjectData>(`${apiBaseUrl}/api/v1/subjects/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveSubject: (id: string) =>
      request<SubjectData>(`${apiBaseUrl}/api/v1/subjects/${id}/archive`, { method: "POST" }),

    restoreSubject: (id: string) =>
      request<SubjectData>(`${apiBaseUrl}/api/v1/subjects/${id}/restore`, { method: "POST" }),

    setSubjectStatus: (id: string, status: "active" | "inactive") =>
      request<SubjectData>(`${apiBaseUrl}/api/v1/subjects/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),

    getSubjectAvailability: (id: string) =>
      request<SubjectAvailabilityData[]>(`${apiBaseUrl}/api/v1/subjects/${id}/availability`),

    addSubjectAvailability: (id: string, branchId: string, academicSessionId: string) =>
      request<SubjectAvailabilityData>(`${apiBaseUrl}/api/v1/subjects/${id}/availability`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ branchId, academicSessionId }),
      }),

    removeSubjectAvailability: (id: string, branchId: string, academicSessionId: string) =>
      request<{ removed: true }>(`${apiBaseUrl}/api/v1/subjects/${id}/availability`, {
        method: "DELETE",
        headers: jsonHeaders,
        body: JSON.stringify({ branchId, academicSessionId }),
      }),
  };
}

export type SubjectApiClient = ReturnType<typeof createSubjectApiClient>;
