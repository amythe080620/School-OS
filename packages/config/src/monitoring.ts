import { getServerEnv } from "./runtime";

/**
 * Monitoring configuration.
 *
 * 02_SYSTEM_ARCHITECTURE.md Section 14 requires monitoring infrastructure.
 * No monitoring vendor has been selected (14_DECISION_LOG.md DEC-019, OPEN)
 * - this module intentionally does NOT wrap a specific vendor's SDK. It
 * exposes only the one monitoring-adjacent signal that already exists:
 * the configured log level.
 *
 * When a monitoring vendor is selected, this module is the single place
 * that changes - callers (this function's consumers) do not need to change,
 * since they never reference a vendor directly.
 */
export interface MonitoringConfig {
  logLevel: "debug" | "info" | "warn" | "error";
  vendorConfigured: boolean;
}

export function getMonitoringConfig(): MonitoringConfig {
  const env = getServerEnv();
  return {
    logLevel: env.LOG_LEVEL,
    vendorConfigured: false,
  };
}
