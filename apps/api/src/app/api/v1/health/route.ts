import { runHealthCheck } from "@school-os/database";
import { apiSuccess, apiInternalError } from "../../../../shared/response";

/**
 * GET /v1/health — unauthenticated, per 04_API_STANDARDS.md Section 14
 * (public endpoints are individually, explicitly designated). Wraps
 * packages/database's runHealthCheck (built in Task 1.5) behind the
 * standard API envelope so it's reachable the same way any other
 * endpoint is.
 */
export async function GET() {
  try {
    const health = await runHealthCheck();
    return apiSuccess(health, health.overall === "unreachable" ? 503 : 200);
  } catch (err) {
    return apiInternalError(err);
  }
}
