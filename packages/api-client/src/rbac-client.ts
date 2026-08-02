/**
 * RBAC API client (Task 1.8) — additive to auth-client.ts, not a
 * modification of it. A separate file since it calls a distinct endpoint
 * family (/v1/rbac/*) with its own concerns, consistent with
 * auth-client.ts's own single-responsibility scope.
 */

export interface MyPermissionsResponse {
  permissions: string[];
  roles: string[];
  isSuperAdmin: boolean;
}

async function getJson<TResponse>(url: string): Promise<TResponse> {
  const response = await fetch(url, { method: "GET", credentials: "include" });
  const json = await response.json();

  if (!response.ok || !json.success) {
    throw new Error(json.error?.message ?? "Request failed.");
  }

  return json.data as TResponse;
}

export function createRbacApiClient(apiBaseUrl: string) {
  return {
    getMyPermissions: () =>
      getJson<MyPermissionsResponse>(`${apiBaseUrl}/api/v1/rbac/my-permissions`),
  };
}

export type RbacApiClient = ReturnType<typeof createRbacApiClient>;
