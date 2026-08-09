export interface UserData {
  id: string;
  schoolId: string | null;
  branchId: string | null;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  avatarFileId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface UserRoleData {
  roleId: string;
  roleName: string;
  roleDisplayName: string;
}

export interface UserListResponse {
  items: UserData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListUsersParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  branchId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "fullName" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class UserApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "UserApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new UserApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createUserApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listUsers: (params: ListUsersParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<UserListResponse>(`${apiBaseUrl}/api/v1/users?${search.toString()}`);
    },

    getUser: (id: string) => request<UserData>(`${apiBaseUrl}/api/v1/users/${id}`),

    inviteUser: (input: Record<string, unknown>) =>
      request<UserData>(`${apiBaseUrl}/api/v1/users`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateUser: (id: string, input: Record<string, unknown>) =>
      request<UserData>(`${apiBaseUrl}/api/v1/users/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    activateUser: (id: string) =>
      request<UserData>(`${apiBaseUrl}/api/v1/users/${id}/activate`, { method: "POST" }),

    deactivateUser: (id: string) =>
      request<UserData>(`${apiBaseUrl}/api/v1/users/${id}/deactivate`, { method: "POST" }),

    getUserRoles: (id: string) => request<UserRoleData[]>(`${apiBaseUrl}/api/v1/users/${id}/roles`),

    getAssignableRoles: () =>
      request<UserRoleData[]>(`${apiBaseUrl}/api/v1/users/assignable-roles`),

    assignRole: (id: string, roleName: string) =>
      request<{ assigned: true }>(`${apiBaseUrl}/api/v1/users/${id}/roles`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ roleName }),
      }),

    revokeRole: (id: string, roleName: string) =>
      request<{ revoked: true }>(`${apiBaseUrl}/api/v1/users/${id}/roles`, {
        method: "DELETE",
        headers: jsonHeaders,
        body: JSON.stringify({ roleName }),
      }),
  };
}

export type UserApiClient = ReturnType<typeof createUserApiClient>;
