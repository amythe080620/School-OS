import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { getDatabaseClient } from "../client";
import * as schema from "../schema";
import {
  seedPlatformRoles,
  seedPlatformPermissions,
  seedPlatformRolePermissions,
  seedActionLevelPermissions,
  seedActionLevelRolePermissions,
} from "./platform-roles";
import { seedDefaultPermissionGroups } from "./permission-groups";

/**
 * Seed framework.
 *
 * A seed function takes the Database Client and performs idempotent
 * inserts (safe to run more than once without duplicating data,
 * consistent with the idempotency principle already fixed platform-wide in
 * 04_API_STANDARDS.md Section 20). Registered seeds run in array order,
 * so later seeds may depend on earlier ones - platform-roles must run
 * before platform-permissions' role_permission wiring, and both before
 * the Task 1.8 action-level/permission-group seeds.
 */

export type SeedFunction = (db: PostgresJsDatabase<typeof schema>) => Promise<void>;

const registeredSeeds: Array<{ name: string; run: SeedFunction }> = [
  { name: "platform-roles", run: seedPlatformRoles },
  { name: "platform-permissions", run: seedPlatformPermissions },
  { name: "platform-role-permissions", run: seedPlatformRolePermissions },
  { name: "action-level-permissions", run: seedActionLevelPermissions },
  { name: "action-level-role-permissions", run: seedActionLevelRolePermissions },
  { name: "default-permission-groups", run: seedDefaultPermissionGroups },
];

export async function runSeeds(): Promise<void> {
  const db = getDatabaseClient();

  if (registeredSeeds.length === 0) {
    console.log("No seeds registered yet - nothing to run.");
    return;
  }

  for (const seed of registeredSeeds) {
    console.log(`Running seed: ${seed.name}`);
    await seed.run(db);
    console.log(`Completed seed: ${seed.name}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runSeeds()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed run failed:", err);
      process.exit(1);
    });
}
