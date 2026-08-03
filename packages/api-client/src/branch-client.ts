export interface BranchData {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  status: "active" | "inactive";
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  timezone: string | null;
  workingHoursStart: string | null;
  workingHoursEnd: string | null;
  logoFileId: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface BranchListResponse {
  items: BranchData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListBranchesParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  schoolId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "name" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class BranchApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "BranchApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new BranchApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createBranchApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listBranches: (params: ListBranchesParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<BranchListResponse>(`${apiBaseUrl}/api/v1/branches?${search.toString()}`);
    },

    getBranch: (id: string) => request<BranchData>(`${apiBaseUrl}/api/v1/branches/${id}`),

    createBranch: (input: Record<string, unknown>) =>
      request<BranchData>(`${apiBaseUrl}/api/v1/branches`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateBranch: (id: string, input: Record<string, unknown>) =>
      request<BranchData>(`${apiBaseUrl}/api/v1/branches/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveBranch: (id: string) =>
      request<BranchData>(`${apiBaseUrl}/api/v1/branches/${id}/archive`, { method: "POST" }),

    restoreBranch: (id: string) =>
      request<BranchData>(`${apiBaseUrl}/api/v1/branches/${id}/restore`, { method: "POST" }),

    setBranchStatus: (id: string, status: "active" | "inactive") =>
      request<BranchData>(`${apiBaseUrl}/api/v1/branches/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),

    uploadBranchLogo: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("logo", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/branches/${id}/logo`, {
        method: "POST",
        body: formData,
      });
    },
  };
}

export type BranchApiClient = ReturnType<typeof createBranchApiClient>;
