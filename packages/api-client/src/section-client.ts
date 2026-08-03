export interface SectionData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity: number | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface SectionListResponse {
  items: SectionData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListSectionsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  branchId?: string | undefined;
  academicSessionId?: string | undefined;
  classId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "displayOrder" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class SectionApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "SectionApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new SectionApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createSectionApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listSections: (params: ListSectionsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<SectionListResponse>(`${apiBaseUrl}/api/v1/sections?${search.toString()}`);
    },

    getSection: (id: string) => request<SectionData>(`${apiBaseUrl}/api/v1/sections/${id}`),

    createSection: (input: Record<string, unknown>) =>
      request<SectionData>(`${apiBaseUrl}/api/v1/sections`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateSection: (id: string, input: Record<string, unknown>) =>
      request<SectionData>(`${apiBaseUrl}/api/v1/sections/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveSection: (id: string) =>
      request<SectionData>(`${apiBaseUrl}/api/v1/sections/${id}/archive`, { method: "POST" }),

    restoreSection: (id: string) =>
      request<SectionData>(`${apiBaseUrl}/api/v1/sections/${id}/restore`, { method: "POST" }),

    setSectionStatus: (id: string, status: "active" | "inactive") =>
      request<SectionData>(`${apiBaseUrl}/api/v1/sections/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),
  };
}

export type SectionApiClient = ReturnType<typeof createSectionApiClient>;
