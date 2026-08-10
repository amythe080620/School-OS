export interface NotificationEventData {
  id: string;
  schoolId: string;
  branchId: string | null;
  sourceModule: string;
  sourceType: string;
  sourceId: string | null;
  eventType: string;
  templateKey: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationDeliveryData {
  id: string;
  notificationEventId: string;
  recipientUserId: string;
  channel: "in_app" | "email" | "sms";
  status: "pending" | "sent" | "failed" | "read";
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  event: NotificationEventData;
}

export interface NotificationListResponse {
  items: NotificationDeliveryData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export class NotificationApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "NotificationApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new NotificationApiClientError(error.code, error.message);
  }
  return json.data as T;
}

export function createNotificationApiClient(apiBaseUrl: string) {
  return {
    listNotifications: (page = 1, pageSize = 20, unreadOnly = false) => {
      const search = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        unreadOnly: String(unreadOnly),
      });
      return request<NotificationListResponse>(
        `${apiBaseUrl}/api/v1/notifications?${search.toString()}`,
      );
    },

    getUnreadCount: () =>
      request<{ count: number }>(`${apiBaseUrl}/api/v1/notifications/unread-count`),

    markRead: (id: string) =>
      request<NotificationDeliveryData>(`${apiBaseUrl}/api/v1/notifications/${id}/read`, {
        method: "POST",
      }),
  };
}

export type NotificationApiClient = ReturnType<typeof createNotificationApiClient>;
