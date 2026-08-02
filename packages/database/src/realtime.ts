import { getClientEnv } from "@school-os/config";

/**
 * Realtime configuration and health check.
 *
 * No Business Module in Phase 1-6 has an approved requirement for realtime
 * subscriptions yet (01_MASTER_HANDBOOK.md Section 14's eleven modules are
 * all request/response oriented). This module exists so reachability can be
 * verified now (Task 1.5's explicit requirement) without adopting realtime
 * as an architectural pattern prematurely (06_DEVELOPMENT_RULES.md
 * Section 21, YAGNI - 11_CODING_STANDARDS.md Section 6).
 *
 * IMPLEMENTATION NOTE (discovered during real local testing, Task 1.5):
 * the obvious approach - open a WebSocket channel via the Supabase SDK's
 * client.channel().subscribe() and wait for a SUBSCRIBED/CHANNEL_ERROR
 * callback - was tested first and found to CRASH THE ENTIRE PROCESS with
 * an uncaught "Maximum call stack size exceeded" when the target host is
 * unreachable: the underlying @supabase/realtime-js reconnection logic
 * recurses without bound on repeated connection failure, and this happens
 * before any application-level timeout has a chance to fire, since the
 * crash is a synchronous, uncaught exception outside the Promise chain
 * being awaited. A health check that can crash the process it's checking
 * from is worse than no health check - so this uses a plain HTTP
 * reachability probe against the Realtime endpoint instead, which carries
 * no such risk and still proves genuine network/DNS/TLS reachability to
 * the correct host and path.
 */

export interface RealtimeHealthResult {
  reachable: boolean;
  error?: string;
}

/**
 * Verifies the Realtime service's HTTP endpoint responds at all, using a
 * plain fetch with a hard timeout (AbortController) - no WebSocket upgrade
 * is attempted, avoiding the crash described above entirely. A 2xx-5xx
 * HTTP response (even an error page) still proves the host is reachable
 * and routing to the Realtime service; only a network-level failure
 * (DNS, connection refused, timeout) is reported as unreachable.
 */
export async function checkRealtimeHealth(timeoutMs = 5000): Promise<RealtimeHealthResult> {
  const env = getClientEnv();
  const realtimeUrl = new URL("/realtime/v1/", env.NEXT_PUBLIC_SUPABASE_URL);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    await fetch(realtimeUrl, {
      method: "GET",
      signal: controller.signal,
      headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    });
    // Any response at all (including a 4xx from the realtime endpoint
    // rejecting a plain GET where it expects a WebSocket upgrade) proves
    // network reachability, which is what this check exists to verify.
    return { reachable: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? `No response within ${timeoutMs}ms`
          : err.message
        : "Unknown realtime connectivity error";
    return { reachable: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
}
