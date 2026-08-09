export interface ParentData {
  id: string;
  schoolId: string;
  userId: string | null;
  fullName: string;
  mobileNumber: string | null;
  alternateMobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  occupation: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface StudentGuardianRelationshipData {
  id: string;
  parentId: string;
  studentId: string;
  relationship: string | null;
  isEmergencyContact: boolean;
  createdAt: string;
}

export interface ParentListResponse {
  items: ParentData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListParentsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  branchId?: string | undefined;
  studentId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "fullName" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class ParentApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ParentApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new ParentApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createParentApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listParents: (params: ListParentsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<ParentListResponse>(`${apiBaseUrl}/api/v1/parents?${search.toString()}`);
    },

    getParent: (id: string) => request<ParentData>(`${apiBaseUrl}/api/v1/parents/${id}`),

    createParent: (input: Record<string, unknown>) =>
      request<ParentData>(`${apiBaseUrl}/api/v1/parents`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateParent: (id: string, input: Record<string, unknown>) =>
      request<ParentData>(`${apiBaseUrl}/api/v1/parents/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveParent: (id: string) =>
      request<ParentData>(`${apiBaseUrl}/api/v1/parents/${id}/archive`, { method: "POST" }),

    restoreParent: (id: string) =>
      request<ParentData>(`${apiBaseUrl}/api/v1/parents/${id}/restore`, { method: "POST" }),

    setParentStatus: (id: string, status: "active" | "inactive") =>
      request<ParentData>(`${apiBaseUrl}/api/v1/parents/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),

    uploadParentPhoto: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("photo", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/parents/${id}/photo`, {
        method: "POST",
        body: formData,
      });
    },

    getParentRelationships: (id: string) =>
      request<StudentGuardianRelationshipData[]>(
        `${apiBaseUrl}/api/v1/parents/${id}/relationships`,
      ),

    addStudentGuardianRelationship: (
      id: string,
      studentId: string,
      relationship?: string,
      isEmergencyContact?: boolean,
    ) =>
      request<StudentGuardianRelationshipData>(`${apiBaseUrl}/api/v1/parents/${id}/relationships`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          studentId,
          relationship,
          isEmergencyContact: isEmergencyContact ?? false,
        }),
      }),
  };
}

export type ParentApiClient = ReturnType<typeof createParentApiClient>;
