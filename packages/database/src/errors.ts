/**
 * Database/Supabase error handling framework.
 *
 * Wraps raw driver/SDK errors (postgres.js errors, Supabase SDK errors) into
 * a small set of typed, catchable error classes so calling code
 * (eventually, the Repository/Service layers in apps/api) can distinguish
 * failure categories without inspecting driver-specific error shapes.
 * Never exposes raw driver error text to an API response
 * (04_API_STANDARDS.md Section 7 / 09_SECURITY_GUIDE.md Section 3) - that
 * translation happens at the API layer using these typed classes, not by
 * passing the original error through.
 */

export class DatabaseError extends Error {
  constructor(
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = "DatabaseError";
  }
}

/** Connection could not be established at all (network, wrong host, auth failure). */
export class DatabaseConnectionError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "DatabaseConnectionError";
  }
}

/** A query executed but violated a constraint (unique, foreign key, not-null). */
export class DatabaseConstraintError extends DatabaseError {
  constructor(
    message: string,
    public readonly constraintName: string | undefined,
    cause?: unknown,
  ) {
    super(message, cause);
    this.name = "DatabaseConstraintError";
  }
}

/** Row Level Security denied the operation - distinct from a constraint violation. */
export class DatabaseAccessDeniedError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause);
    this.name = "DatabaseAccessDeniedError";
  }
}

/**
 * Translates a raw postgres.js error into one of the typed errors above,
 * based on the Postgres error code (SQLSTATE) - never on parsing the
 * message text, which is locale-dependent and unstable across versions.
 */
export function translatePostgresError(err: unknown): DatabaseError {
  const pgError = err as { code?: string; message?: string; constraint_name?: string };

  if (!pgError?.code) {
    return new DatabaseError(pgError?.message ?? "Unknown database error", err);
  }

  switch (pgError.code) {
    case "23505": // unique_violation
    case "23503": // foreign_key_violation
    case "23502": // not_null_violation
      return new DatabaseConstraintError(
        pgError.message ?? "Database constraint violated",
        pgError.constraint_name,
        err,
      );
    case "42501": // insufficient_privilege (RLS denial surfaces here)
      return new DatabaseAccessDeniedError(
        pgError.message ?? "Access denied by Row Level Security",
        err,
      );
    case "ECONNREFUSED":
    case "ETIMEDOUT":
    case "57P03": // cannot_connect_now
      return new DatabaseConnectionError(
        pgError.message ?? "Could not connect to the database",
        err,
      );
    default:
      return new DatabaseError(pgError.message ?? "Database error", err);
  }
}
