/**
 * Profile API client (Task 1.9) — additive to auth-client.ts and
 * rbac-client.ts, same single-responsibility pattern: one file per
 * endpoint family.
 */

export interface ProfileData {
  userId: string;
  email: string;
  fullName: string;
  avatarFileId: string | null;
  lastLoginAt: string | null;
  schoolId: string | null;
  branchId: string | null;
}

export interface PreferencesData {
  theme: "light" | "dark" | "system";
  locale: string;
  emailNotificationsEnabled: boolean;
  whatsappNotificationsEnabled: boolean;
}

export interface SessionListItem {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  createdAt: string;
}

export class ProfileApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ProfileApiClientError";
  }
}

async function request<TResponse>(url: string, options: RequestInit = {}): Promise<TResponse> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();

  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new ProfileApiClientError(error.code, error.message, error.fields);
  }

  return json.data as TResponse;
}

export function createProfileApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    getProfile: () => request<ProfileData>(`${apiBaseUrl}/api/v1/profile`),

    updateProfile: (input: { fullName?: string }) =>
      request<{ updated: true }>(`${apiBaseUrl}/api/v1/profile`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    uploadAvatar: (file: File) => {
      const formData = new FormData();
      formData.append("avatar", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/profile/avatar`, {
        method: "POST",
        body: formData,
      });
    },

    changePassword: (newPassword: string) =>
      request<{ changed: true }>(`${apiBaseUrl}/api/v1/account/change-password`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ newPassword }),
      }),

    getPreferences: () => request<PreferencesData>(`${apiBaseUrl}/api/v1/preferences`),

    updatePreferences: (input: Partial<PreferencesData>) =>
      request<{ updated: true }>(`${apiBaseUrl}/api/v1/preferences`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    getSessions: () => request<SessionListItem[]>(`${apiBaseUrl}/api/v1/sessions`),

    terminateSession: (sessionId: string) =>
      request<{ terminated: true }>(`${apiBaseUrl}/api/v1/sessions/${sessionId}`, {
        method: "DELETE",
      }),

    getActivity: () => request<ActivityItem[]>(`${apiBaseUrl}/api/v1/activity`),
  };
}

export type ProfileApiClient = ReturnType<typeof createProfileApiClient>;
