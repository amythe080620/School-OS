export interface AnnouncementData {
  id: string;
  schoolId: string;
  branchId: string | null;
  sectionId: string | null;
  title: string;
  body: string;
  audienceRoles: string[];
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface AnnouncementListResponse {
  items: AnnouncementData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListAnnouncementsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  branchId?: string | undefined;
  includeArchived?: boolean | undefined;
}

export class AnnouncementApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AnnouncementApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new AnnouncementApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createAnnouncementApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listAnnouncements: (params: ListAnnouncementsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<AnnouncementListResponse>(
        `${apiBaseUrl}/api/v1/announcements?${search.toString()}`,
      );
    },

    getMyFeed: (page = 1, pageSize = 20) => {
      const search = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      return request<AnnouncementListResponse>(
        `${apiBaseUrl}/api/v1/announcements/feed?${search.toString()}`,
      );
    },

    getAnnouncement: (id: string) =>
      request<AnnouncementData>(`${apiBaseUrl}/api/v1/announcements/${id}`),

    createAnnouncement: (input: Record<string, unknown>) =>
      request<AnnouncementData>(`${apiBaseUrl}/api/v1/announcements`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateAnnouncement: (id: string, input: Record<string, unknown>) =>
      request<AnnouncementData>(`${apiBaseUrl}/api/v1/announcements/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveAnnouncement: (id: string) =>
      request<AnnouncementData>(`${apiBaseUrl}/api/v1/announcements/${id}/archive`, {
        method: "POST",
      }),

    restoreAnnouncement: (id: string) =>
      request<AnnouncementData>(`${apiBaseUrl}/api/v1/announcements/${id}/restore`, {
        method: "POST",
      }),
  };
}

export type AnnouncementApiClient = ReturnType<typeof createAnnouncementApiClient>;
