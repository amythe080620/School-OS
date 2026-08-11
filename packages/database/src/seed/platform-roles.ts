import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../schema";

/**
 * Seeds the 8 fixed Roles defined in 01_MASTER_HANDBOOK.md Section 12 -
 * these are platform-owned and never created ad hoc
 * (03_DATABASE_ARCHITECTURE.md Section 3.3). Idempotent: uses
 * ON CONFLICT DO NOTHING on the unique `name` column, safe to run more
 * than once (04_API_STANDARDS.md Section 20's idempotency principle
 * applied to seed data).
 */
export const seedPlatformRoles = async (db: PostgresJsDatabase<typeof schema>): Promise<void> => {
  await db
    .insert(schema.role)
    .values([
      {
        name: "super_admin",
        displayName: "Super Admin",
        description: "Platform operator, oversees all Schools.",
      },
      {
        name: "school_owner",
        displayName: "School Owner / Director",
        description: "Highest authority within a single School tenant.",
      },
      {
        name: "school_administrator",
        displayName: "School Administrator",
        description: "Manages School-wide configuration and operations.",
      },
      {
        name: "branch_head",
        displayName: "Branch Head / Principal",
        description: "Manages operations for a specific Branch.",
      },
      {
        name: "teacher",
        displayName: "Teacher / Academic Staff",
        description: "Delivers academic content, manages classes, attendance, grading.",
      },
      {
        name: "non_teaching_staff",
        displayName: "Non-Teaching Staff",
        description: "Supports administrative, operational, or support functions.",
      },
      {
        name: "student",
        displayName: "Student",
        description: "Consumes academic content, views personal records and schedules.",
      },
      {
        name: "parent",
        displayName: "Parent / Guardian",
        description: "Monitors their child/children's academic and administrative information.",
      },
    ])
    .onConflictDoNothing({ target: schema.role.name });
};

/**
 * Seeds a minimal Permission set scoped strictly to what Phase 1 itself
 * implements (Platform Administration, School & Branch Management,
 * User & Role Management, per 01_MASTER_HANDBOOK.md Section 14) - not a
 * fabricated, comprehensive permission catalog for modules that don't
 * exist yet (06_DEVELOPMENT_RULES.md Section 21, YAGNI). Expanded as each
 * later Business Module is actually built.
 */
export const seedPlatformPermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  await db
    .insert(schema.permission)
    .values([
      {
        key: "platform:manage_schools",
        description: "Onboard, suspend, and manage School tenants.",
      },
      { key: "school:manage_branches", description: "Create and manage Branches within a School." },
      {
        key: "school:manage_users",
        description: "Invite, edit, and manage Users within a School.",
      },
      { key: "school:manage_settings", description: "Edit School-level configuration." },
    ])
    .onConflictDoNothing({ target: schema.permission.key });
};

/**
 * Task 1.8: granular, action-level permissions (Create/Read/Update/Delete)
 * for the resources Phase 1 actually implements (School, Branch, User,
 * Role). ADDITIVE to the coarse permissions seeded above by
 * seedPlatformPermissions - "Never rewrite completed work" (per the
 * Implementation Mode principles) means the Task 1.6 permissions are
 * never removed or renamed, only extended alongside.
 *
 * Export and Approve are reserved action types (defined in the
 * PermissionAction vocabulary, apps/api/src/modules/rbac/action-types.ts)
 * but no concrete "export" or "approve" permission is seeded for any
 * resource here - no Phase 1 resource has a real export/approve behavior
 * yet, and fabricating permissions with no feature behind them would
 * violate YAGNI (06_DEVELOPMENT_RULES.md Section 21). They are added when
 * the feature that needs them is actually built.
 */
export const seedActionLevelPermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  const resources = [
    "school",
    "branch",
    "user",
    "role",
    "academic_session",
    "class",
    "section",
    "subject",
    "teacher",
    "student",
    "parent",
    "attendance",
    "exam",
    "homework",
    "announcement",
    "fee",
    "payment",
    "report",
  ] as const;
  const actions = ["create", "read", "update", "delete"] as const;

  const values = resources.flatMap((resource) =>
    actions.map((action) => ({
      key: `${resource}:${action}`,
      description: `${action[0]!.toUpperCase()}${action.slice(1)} ${resource} records.`,
    })),
  );

  await db.insert(schema.permission).values(values).onConflictDoNothing({
    target: schema.permission.key,
  });
};

/**
 * Wires the granular permissions to roles, additive to
 * seedPlatformRolePermissions's existing coarse-permission wiring:
 * - super_admin: full CRUD on school (platform-level tenant management).
 * - school_owner / school_administrator: full CRUD on branch, user, role
 *   within their own School (already tenant-scoped via RLS + application
 *   tenant context, per 03_DATABASE_ARCHITECTURE.md Section 5.1 - a
 *   Role's permission does not itself carry tenant scope, the request
 *   context does).
 * - branch_head: read-only on branch/user/role - operates within a Branch,
 *   does not manage School-wide User/Role assignment
 *   (01_MASTER_HANDBOOK.md Section 12's Role definitions).
 */
export const seedActionLevelRolePermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  const roles = await db.select().from(schema.role);
  const permissions = await db.select().from(schema.permission);

  const roleByName = new Map(roles.map((r) => [r.name, r]));
  const permByKey = new Map(permissions.map((p) => [p.key, p]));

  const superAdmin = roleByName.get("super_admin");
  const schoolOwner = roleByName.get("school_owner");
  const schoolAdmin = roleByName.get("school_administrator");
  const branchHead = roleByName.get("branch_head");
  const teacherRole = roleByName.get("teacher");

  if (!superAdmin || !schoolOwner || !schoolAdmin || !branchHead || !teacherRole) {
    throw new Error(
      "seedActionLevelRolePermissions: expected roles missing - run seedPlatformRoles first.",
    );
  }

  const assignments: Array<{ roleId: string; permissionId: string }> = [];

  const addFullCrud = (roleId: string, resource: string) => {
    for (const action of ["create", "read", "update", "delete"]) {
      const perm = permByKey.get(`${resource}:${action}`);
      if (perm) assignments.push({ roleId, permissionId: perm.id });
    }
  };
  const addReadOnly = (roleId: string, resource: string) => {
    const perm = permByKey.get(`${resource}:read`);
    if (perm) assignments.push({ roleId, permissionId: perm.id });
  };

  addFullCrud(superAdmin.id, "school");

  // Task 2.1: a School's own leadership can view/edit their own School's
  // profile (read + update), while onboarding/removing a School tenant
  // (create/delete) remains exclusively Super Admin's action, per the
  // task's explicit "Only Super Admin can create schools" requirement.
  // The Service layer (not seeded here) additionally enforces that this
  // grant only ever applies to the caller's OWN school - see
  // modules/school/services/school-service.ts's tenant-match check.
  const schoolReadPerm = permByKey.get("school:read");
  const schoolUpdatePerm = permByKey.get("school:update");
  if (schoolReadPerm) {
    assignments.push({ roleId: schoolOwner.id, permissionId: schoolReadPerm.id });
    assignments.push({ roleId: schoolAdmin.id, permissionId: schoolReadPerm.id });
    assignments.push({ roleId: branchHead.id, permissionId: schoolReadPerm.id });
  }
  if (schoolUpdatePerm) {
    assignments.push({ roleId: schoolOwner.id, permissionId: schoolUpdatePerm.id });
    assignments.push({ roleId: schoolAdmin.id, permissionId: schoolUpdatePerm.id });
  }

  for (const roleId of [schoolOwner.id, schoolAdmin.id]) {
    addFullCrud(roleId, "branch");
    addFullCrud(roleId, "user");
    addFullCrud(roleId, "role");
    addFullCrud(roleId, "academic_session");
    addFullCrud(roleId, "class");
    addFullCrud(roleId, "section");
    addFullCrud(roleId, "subject");
    addFullCrud(roleId, "teacher");
    addFullCrud(roleId, "student");
    addFullCrud(roleId, "parent");
    addFullCrud(roleId, "attendance");
    addFullCrud(roleId, "exam");
    addFullCrud(roleId, "homework");
    addFullCrud(roleId, "announcement");
    addFullCrud(roleId, "fee");
    addFullCrud(roleId, "payment");
    addFullCrud(roleId, "report");
  }

  addReadOnly(branchHead.id, "branch");
  addReadOnly(branchHead.id, "user");
  addReadOnly(branchHead.id, "role");

  // Task 2.2: "Branch Admin can view/update only their assigned branch" -
  // resolved as branch_head (our closed 8-Role set has no separate
  // "Branch Admin" role, same resolution pattern as Task 2.1's "School
  // Admin" -> school_administrator). Granting branch:update here only
  // passes the route-level gate; the Service layer
  // (modules/branch/services/branch-service.ts) restricts branch_head to
  // their own exact assigned branch, not every branch in their School.
  const branchUpdatePerm = permByKey.get("branch:update");
  if (branchUpdatePerm) {
    assignments.push({ roleId: branchHead.id, permissionId: branchUpdatePerm.id });
  }

  // Task 2.4: Branch Head manages Classes within their own assigned Branch
  // (Class Service's own tenant-match check further scopes this to their
  // exact branchId, same 3-tier model as Branch Management).
  const classReadPerm = permByKey.get("class:read");
  const classCreatePerm = permByKey.get("class:create");
  const classUpdatePerm = permByKey.get("class:update");
  if (classReadPerm) assignments.push({ roleId: branchHead.id, permissionId: classReadPerm.id });
  if (classCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: classCreatePerm.id });
  if (classUpdatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: classUpdatePerm.id });

  const sectionReadPerm = permByKey.get("section:read");
  const sectionCreatePerm = permByKey.get("section:create");
  const sectionUpdatePerm = permByKey.get("section:update");
  if (sectionReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: sectionReadPerm.id });
  if (sectionCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: sectionCreatePerm.id });
  if (sectionUpdatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: sectionUpdatePerm.id });

  // Task 2.6: Subject is School-owned, not Branch-owned - Branch Head can
  // view Subjects but does not manage the School-wide Subject catalog,
  // unlike Class/Section which they DO manage within their own Branch.
  const subjectReadPerm = permByKey.get("subject:read");
  if (subjectReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: subjectReadPerm.id });

  // Task 2.7: "Branch Admin manages only Teachers in their Branch" -
  // create/read/update (no delete), matching Class/Section's grant.
  const teacherReadPerm = permByKey.get("teacher:read");
  const teacherCreatePerm = permByKey.get("teacher:create");
  const teacherUpdatePerm = permByKey.get("teacher:update");
  if (teacherReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: teacherReadPerm.id });
  if (teacherCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: teacherCreatePerm.id });
  if (teacherUpdatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: teacherUpdatePerm.id });

  // Task 2.8: "Branch Admin manages only Students in their Branch" -
  // create/read/update (no delete), matching Teacher's grant pattern.
  const studentReadPerm = permByKey.get("student:read");
  const studentCreatePerm = permByKey.get("student:create");
  const studentUpdatePerm = permByKey.get("student:update");
  if (studentReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: studentReadPerm.id });
  if (studentCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: studentCreatePerm.id });
  if (studentUpdatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: studentUpdatePerm.id });

  // Task 2.9: "Branch-level users can only access Parent records
  // associated with Students in their permitted Branch scope" - read-only,
  // unlike Student/Class/Section's create/update grant: a Parent may span
  // multiple Branches via sibling relationships, so unilateral Parent
  // record management stays School-level, while Branch Head can still
  // view the Parent info relevant to their own Students.
  const parentReadPerm = permByKey.get("parent:read");
  if (parentReadPerm) assignments.push({ roleId: branchHead.id, permissionId: parentReadPerm.id });

  // Phase 3, Task 3.1: Attendance - "Teachers can mark Attendance"
  // (07_PHASE_DEVELOPMENT_PLAN.md Section 27.3's Output). Both Branch
  // Head and Teacher get create/read/update (no delete) - scoped by
  // user_account.branchId at the Service layer, the same mechanism
  // already used for branch_head throughout Phase 2, since no
  // Teacher-entity-to-User-account link exists yet (see this Service's
  // own docblock for why).
  const attendanceReadPerm = permByKey.get("attendance:read");
  const attendanceCreatePerm = permByKey.get("attendance:create");
  const attendanceUpdatePerm = permByKey.get("attendance:update");
  for (const roleId of [branchHead.id, teacherRole.id]) {
    if (attendanceReadPerm) assignments.push({ roleId, permissionId: attendanceReadPerm.id });
    if (attendanceCreatePerm) assignments.push({ roleId, permissionId: attendanceCreatePerm.id });
    if (attendanceUpdatePerm) assignments.push({ roleId, permissionId: attendanceUpdatePerm.id });
  }

  // Phase 3, Task 3.2: Exam and Homework - same Branch/Teacher scoping
  // rationale as Attendance above.
  const examReadPerm = permByKey.get("exam:read");
  const examCreatePerm = permByKey.get("exam:create");
  const examUpdatePerm = permByKey.get("exam:update");
  const homeworkReadPerm = permByKey.get("homework:read");
  const homeworkCreatePerm = permByKey.get("homework:create");
  const homeworkUpdatePerm = permByKey.get("homework:update");
  for (const roleId of [branchHead.id, teacherRole.id]) {
    if (examReadPerm) assignments.push({ roleId, permissionId: examReadPerm.id });
    if (examCreatePerm) assignments.push({ roleId, permissionId: examCreatePerm.id });
    if (examUpdatePerm) assignments.push({ roleId, permissionId: examUpdatePerm.id });
    if (homeworkReadPerm) assignments.push({ roleId, permissionId: homeworkReadPerm.id });
    if (homeworkCreatePerm) assignments.push({ roleId, permissionId: homeworkCreatePerm.id });
    if (homeworkUpdatePerm) assignments.push({ roleId, permissionId: homeworkUpdatePerm.id });
  }

  // Phase 4: Announcement - locked Acceptance Criteria says "School/Branch
  // roles can post Announcements to correctly scoped audiences" - Branch
  // Head gets create/read/update (no delete, matching Exam/Homework's
  // pattern). Teacher gets read-only - they're the audience for most
  // Announcements, not typically an author, unlike Attendance/Exam/
  // Homework where Teacher is the primary actor.
  const announcementReadPerm = permByKey.get("announcement:read");
  const announcementCreatePerm = permByKey.get("announcement:create");
  const announcementUpdatePerm = permByKey.get("announcement:update");
  if (announcementReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: announcementReadPerm.id });
  if (announcementCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: announcementCreatePerm.id });
  if (announcementUpdatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: announcementUpdatePerm.id });
  if (announcementReadPerm)
    assignments.push({ roleId: teacherRole.id, permissionId: announcementReadPerm.id });

  // Phase 5: Fee & Finance - Branch Head gets fee:read only (Fee
  // Structure/Assignment definition is a School-level financial policy
  // decision, unlike Attendance/Exam/Homework where Branch Head is the
  // primary actor) plus payment:read+create (collecting a Fee payment
  // at the Branch desk is realistic day-to-day work). No payment:update
  // or payment:delete grant to ANY non-Super-Admin role beyond the
  // school_owner/school_administrator addFullCrud above is meaningful
  // in practice - Payment has no update/delete route at all (row-level
  // history: immutable once created, see schema/finance.ts's docblock).
  const feeReadPerm = permByKey.get("fee:read");
  const paymentReadPerm = permByKey.get("payment:read");
  const paymentCreatePerm = permByKey.get("payment:create");
  if (feeReadPerm) assignments.push({ roleId: branchHead.id, permissionId: feeReadPerm.id });
  if (paymentReadPerm)
    assignments.push({ roleId: branchHead.id, permissionId: paymentReadPerm.id });
  if (paymentCreatePerm)
    assignments.push({ roleId: branchHead.id, permissionId: paymentCreatePerm.id });

  // Phase 6: Reporting - Branch Head gets read-only access to Reports/
  // Dashboards, scoped to their own Branch by the same Branch-scoped
  // Service pattern as every other module. Teacher does not get this -
  // reporting/dashboards are a management capability here, matching
  // "Management Dashboard" in the locked scope, not a day-to-day
  // teaching action.
  const reportReadPerm = permByKey.get("report:read");
  if (reportReadPerm) assignments.push({ roleId: branchHead.id, permissionId: reportReadPerm.id });

  if (assignments.length > 0) {
    await db
      .insert(schema.rolePermission)
      .values(assignments)
      .onConflictDoNothing({
        target: [schema.rolePermission.roleId, schema.rolePermission.permissionId],
      });
  }
};

/**
 * Wires the minimal Phase 1 Role-Permission assignments: super_admin gets
 * platform:manage_schools; school_owner and school_administrator get the
 * three school:* permissions. Every other Role has zero permissions in
 * Phase 1 by design - no other Business Module exists for them to act on
 * yet.
 */
export const seedPlatformRolePermissions = async (
  db: PostgresJsDatabase<typeof schema>,
): Promise<void> => {
  const roles = await db.select().from(schema.role);
  const permissions = await db.select().from(schema.permission);

  const roleByName = new Map(roles.map((r) => [r.name, r]));
  const permByKey = new Map(permissions.map((p) => [p.key, p]));

  const superAdmin = roleByName.get("super_admin");
  const schoolOwner = roleByName.get("school_owner");
  const schoolAdmin = roleByName.get("school_administrator");
  const manageSchools = permByKey.get("platform:manage_schools");
  const manageBranches = permByKey.get("school:manage_branches");
  const manageUsers = permByKey.get("school:manage_users");
  const manageSettings = permByKey.get("school:manage_settings");

  if (
    !superAdmin ||
    !schoolOwner ||
    !schoolAdmin ||
    !manageSchools ||
    !manageBranches ||
    !manageUsers ||
    !manageSettings
  ) {
    throw new Error(
      "seedPlatformRolePermissions: expected roles/permissions missing - run seedPlatformRoles and seedPlatformPermissions first.",
    );
  }

  await db
    .insert(schema.rolePermission)
    .values([
      { roleId: superAdmin.id, permissionId: manageSchools.id },
      { roleId: schoolOwner.id, permissionId: manageBranches.id },
      { roleId: schoolOwner.id, permissionId: manageUsers.id },
      { roleId: schoolOwner.id, permissionId: manageSettings.id },
      { roleId: schoolAdmin.id, permissionId: manageBranches.id },
      { roleId: schoolAdmin.id, permissionId: manageUsers.id },
      { roleId: schoolAdmin.id, permissionId: manageSettings.id },
    ])
    .onConflictDoNothing({
      target: [schema.rolePermission.roleId, schema.rolePermission.permissionId],
    });
};
