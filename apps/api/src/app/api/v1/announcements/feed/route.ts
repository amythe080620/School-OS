import { requireAuth } from "../../../../../modules/auth/guards/require-auth";
import {
  listMyAnnouncementFeed,
  getCallerRoleNames,
} from "../../../../../modules/announcement/services/announcement-service";
import { apiSuccess, apiInternalError } from "../../../../../shared/response";

/** GET /v1/announcements/feed - Announcements addressed to the CALLER's own role(s). Not gated by announcement:read; every role is a legitimate recipient. */
export const GET = requireAuth(async (context, request) => {
  try {
    const page = Number(request.nextUrl.searchParams.get("page") ?? "1");
    const pageSize = Number(request.nextUrl.searchParams.get("pageSize") ?? "20");

    if (context.isSuperAdmin) {
      return apiSuccess({ items: [], page, pageSize, total: 0, totalPages: 1 });
    }

    const roleNames = await getCallerRoleNames(context.userId);
    if (roleNames.length === 0) {
      return apiSuccess({ items: [], page, pageSize, total: 0, totalPages: 1 });
    }

    const results = await Promise.all(
      roleNames.map((roleName) =>
        listMyAnnouncementFeed(context.schoolId, roleName, page, pageSize),
      ),
    );
    const seen = new Set<string>();
    const merged = results
      .flatMap((r) => r.rows)
      .filter((row) => {
        if (seen.has(row.id)) return false;
        seen.add(row.id);
        return true;
      });
    const total = Math.max(...results.map((r) => r.total), merged.length);

    return apiSuccess({
      items: merged,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    return apiInternalError(err);
  }
});
