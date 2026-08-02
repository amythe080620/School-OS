import { defineConfig } from "drizzle-kit";

/**
 * Drizzle Kit configuration.
 *
 * Lives at /database/drizzle.config.ts per REPOSITORY_STRUCTURE.md Section 4
 * (Configuration Locations) - schema source lives in
 * packages/database/src/schema (the typed client code's home), generated
 * migration SQL is written to /database/migrations (the single, governed
 * schema-change path per REPOSITORY_STRUCTURE.md Section 9's Ownership
 * Boundaries: "No app writes ad hoc schema changes outside this folder").
 *
 * DATABASE_URL is read directly from process.env here (not via
 * @school-os/config) because drizzle-kit runs as a standalone CLI process
 * outside the application runtime - packages/config's startup-validation
 * machinery is for the running application, not build/tooling scripts.
 * migrate.ts (which runs application code) uses @school-os/config properly.
 */
export default defineConfig({
  schema: "../packages/database/src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
