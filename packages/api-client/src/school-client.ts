export interface SchoolData {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus: "trial" | "active" | "suspended" | "cancelled";
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  logoFileId: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface SchoolSettingsData {
  schoolId: string;
  timezone: string;
  locale: string;
  academicYearStartMonth: number;
  academicYearEndMonth: number;
  currency: string;
  dateFormat: string;
}

export interface SchoolListResponse {
  items: SchoolData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListSchoolsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class SchoolApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "SchoolApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new SchoolApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createSchoolApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listSchools: (params: ListSchoolsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<SchoolListResponse>(`${apiBaseUrl}/api/v1/schools?${search.toString()}`);
    },

    getSchool: (id: string) => request<SchoolData>(`${apiBaseUrl}/api/v1/schools/${id}`),

    createSchool: (input: Record<string, unknown>) =>
      request<SchoolData>(`${apiBaseUrl}/api/v1/schools`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateSchool: (id: string, input: Record<string, unknown>) =>
      request<SchoolData>(`${apiBaseUrl}/api/v1/schools/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveSchool: (id: string) =>
      request<SchoolData>(`${apiBaseUrl}/api/v1/schools/${id}/archive`, { method: "POST" }),

    restoreSchool: (id: string) =>
      request<SchoolData>(`${apiBaseUrl}/api/v1/schools/${id}/restore`, { method: "POST" }),

    getSchoolSettings: (id: string) =>
      request<SchoolSettingsData>(`${apiBaseUrl}/api/v1/schools/${id}/settings`),

    updateSchoolSettings: (id: string, input: Record<string, unknown>) =>
      request<{ updated: true }>(`${apiBaseUrl}/api/v1/schools/${id}/settings`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    uploadSchoolLogo: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("logo", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/schools/${id}/logo`, {
        method: "POST",
        body: formData,
      });
    },
  };
}

export type SchoolApiClient = ReturnType<typeof createSchoolApiClient>;
