export interface AcademicSessionData {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  status: "inactive" | "active" | "closed";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface AcademicSessionListResponse {
  items: AcademicSessionData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListAcademicSessionsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  schoolId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "startDate" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class AcademicSessionApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AcademicSessionApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new AcademicSessionApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createAcademicSessionApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listSessions: (params: ListAcademicSessionsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<AcademicSessionListResponse>(
        `${apiBaseUrl}/api/v1/academic-sessions?${search.toString()}`,
      );
    },

    getSession: (id: string) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}`),

    createSession: (input: Record<string, unknown>) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateSession: (id: string, input: Record<string, unknown>) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    activateSession: (id: string) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}/activate`, {
        method: "POST",
      }),

    closeSession: (id: string) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}/close`, {
        method: "POST",
      }),

    archiveSession: (id: string) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}/archive`, {
        method: "POST",
      }),

    restoreSession: (id: string) =>
      request<AcademicSessionData>(`${apiBaseUrl}/api/v1/academic-sessions/${id}/restore`, {
        method: "POST",
      }),
  };
}

export type AcademicSessionApiClient = ReturnType<typeof createAcademicSessionApiClient>;
