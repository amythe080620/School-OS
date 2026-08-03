export interface ClassData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  name: string;
  code: string;
  displayOrder: number;
  capacity: number | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface ClassListResponse {
  items: ClassData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListClassesParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  branchId?: string | undefined;
  academicSessionId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "displayOrder" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class ClassApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ClassApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new ClassApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createClassApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listClasses: (params: ListClassesParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<ClassListResponse>(`${apiBaseUrl}/api/v1/classes?${search.toString()}`);
    },

    getClass: (id: string) => request<ClassData>(`${apiBaseUrl}/api/v1/classes/${id}`),

    createClass: (input: Record<string, unknown>) =>
      request<ClassData>(`${apiBaseUrl}/api/v1/classes`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateClass: (id: string, input: Record<string, unknown>) =>
      request<ClassData>(`${apiBaseUrl}/api/v1/classes/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveClass: (id: string) =>
      request<ClassData>(`${apiBaseUrl}/api/v1/classes/${id}/archive`, { method: "POST" }),

    restoreClass: (id: string) =>
      request<ClassData>(`${apiBaseUrl}/api/v1/classes/${id}/restore`, { method: "POST" }),

    setClassStatus: (id: string, status: "active" | "inactive") =>
      request<ClassData>(`${apiBaseUrl}/api/v1/classes/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),
  };
}

export type ClassApiClient = ReturnType<typeof createClassApiClient>;
