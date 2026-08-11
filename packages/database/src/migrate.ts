import { migrate } from "drizzle-orm/postgres-js/migrator";
import { sql } from "drizzle-orm";
import { getDatabaseClient, closeDatabaseClient } from "./client";
import { internalHealthCheckPolicyName } from "./schema/_internal";

/**
 * Migration runner.
 *
 * Applies every not-yet-applied migration from database/migrations, in
 * order, tracked via Drizzle's own migrations-journal table
 * (03_DATABASE_ARCHITECTURE.md Section 2.8: ordered, reversible - reversal
 * for this framework's migrations is handled by generating a new
 * corrective migration, drizzle-kit's standard forward-only model, rather
 * than hand-written down-migrations; acceptable at this scale, revisited
 * per 03_DATABASE_ARCHITECTURE.md Section 9 if reversibility tooling needs
 * to change at a later growth stage).
 *
 * Also applies the Row Level Security policy for the internal health-check
 * table (Drizzle's schema builder only supports .enableRLS(), not policy
 * authoring - this is applied as explicit, reviewable raw SQL immediately
 * after the schema migration, consistent with 03_DATABASE_ARCHITECTURE.md
 * Section 5.2's requirement that RLS be a reviewable, non-optional part of
 * every tenant-owned - or, here, infrastructure - table's creation).
 */
async function runMigrations(): Promise<void> {
  const db = getDatabaseClient();

  console.log("Applying migrations from database/migrations ...");
  await migrate(db, { migrationsFolder: "../../database/migrations" });
  console.log("Migrations applied successfully.");

  console.log("Applying Row Level Security policy for _internal_health_check ...");
  await db.execute(
    sql.raw(`
      DROP POLICY IF EXISTS ${internalHealthCheckPolicyName} ON _internal_health_check;
      CREATE POLICY ${internalHealthCheckPolicyName}
        ON _internal_health_check
        FOR SELECT
        TO PUBLIC
        USING (is_deleted = false);
    `),
  );
  console.log("RLS policy applied successfully.");

  // ---------------------------------------------------------------------
  // Task 1.6 — Row Level Security policies for all core platform tables.
  //
  // Pattern (standard for Supabase, per DEC-002/DEC-005): every policy
  // resolves the caller's own school_id via a subquery against
  // user_account keyed on auth.uid() - the JWT-derived current-user id
  // Supabase's PostgREST layer makes available automatically to every
  // query issued through the User/Server Client (03_DATABASE_ARCHITECTURE.md
  // Section 5.2's "database connection/session used by the application
  // layer carries the resolved tenant context"). The Database Client
  // (client.ts, direct Postgres access) bypasses PostgREST and therefore
  // auth.uid() - it relies on application-layer tenant scoping instead
  // (Section 1.3), consistent with the independently-sufficient-layers
  // principle in 09_SECURITY_GUIDE.md Section 5.
  //
  // Super Admins (is_super_admin = true, school_id null) see across all
  // tenants by design - this is the audited, explicit cross-tenant path
  // fixed in 01_MASTER_HANDBOOK.md Section 9 and 09_SECURITY_GUIDE.md
  // Section 5, expressed here as an OR clause on every policy rather than
  // a bypass, so it remains reviewable per-table rather than implicit.
  // ---------------------------------------------------------------------
  console.log("Applying Row Level Security policies for core platform tables ...");
  await db.execute(
    sql.raw(`
      -- Reusable helper: the caller's own school_id (null for Super Admin/unauthenticated).
      CREATE OR REPLACE FUNCTION current_user_school_id() RETURNS uuid AS $$
        SELECT school_id FROM user_account WHERE id = auth.uid() AND is_deleted = false;
      $$ LANGUAGE sql STABLE SECURITY DEFINER;

      CREATE OR REPLACE FUNCTION current_user_is_super_admin() RETURNS boolean AS $$
        SELECT COALESCE(
          (SELECT is_super_admin FROM user_account WHERE id = auth.uid() AND is_deleted = false),
          false
        );
      $$ LANGUAGE sql STABLE SECURITY DEFINER;

      -- school: a user may see their own School; Super Admin sees all.
      DROP POLICY IF EXISTS school_tenant_isolation ON school;
      CREATE POLICY school_tenant_isolation ON school FOR SELECT
        USING (id = current_user_school_id() OR current_user_is_super_admin());

      -- branch, school_settings, user_account, user_role, user_session,
      -- audit_log_entry, file_reference, feature_flag, notification_template:
      -- all scoped by their own school_id column, identical pattern.
      DROP POLICY IF EXISTS branch_tenant_isolation ON branch;
      CREATE POLICY branch_tenant_isolation ON branch FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS school_settings_tenant_isolation ON school_settings;
      CREATE POLICY school_settings_tenant_isolation ON school_settings FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS user_account_tenant_isolation ON user_account;
      CREATE POLICY user_account_tenant_isolation ON user_account FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS user_role_tenant_isolation ON user_role;
      CREATE POLICY user_role_tenant_isolation ON user_role FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS user_session_tenant_isolation ON user_session;
      CREATE POLICY user_session_tenant_isolation ON user_session FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS audit_log_entry_tenant_isolation ON audit_log_entry;
      CREATE POLICY audit_log_entry_tenant_isolation ON audit_log_entry FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS file_reference_tenant_isolation ON file_reference;
      CREATE POLICY file_reference_tenant_isolation ON file_reference FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- feature_flag, notification_template: nullable school_id means
      -- "platform default" (visible to everyone) OR the caller's own
      -- School's override OR Super Admin sees all - per the Shared
      -- Reference Data ownership pattern documented in their schema files.
      DROP POLICY IF EXISTS feature_flag_tenant_isolation ON feature_flag;
      CREATE POLICY feature_flag_tenant_isolation ON feature_flag FOR SELECT
        USING (
          school_id IS NULL
          OR school_id = current_user_school_id()
          OR current_user_is_super_admin()
        );

      DROP POLICY IF EXISTS notification_template_tenant_isolation ON notification_template;
      CREATE POLICY notification_template_tenant_isolation ON notification_template FOR SELECT
        USING (
          school_id IS NULL
          OR school_id = current_user_school_id()
          OR current_user_is_super_admin()
        );

      -- role, permission, role_permission: Platform-owned reference data
      -- (03_DATABASE_ARCHITECTURE.md Section 3.3) - readable by any
      -- authenticated user (needed to resolve one's own permissions),
      -- never school-scoped since they carry no school_id at all.
      DROP POLICY IF EXISTS role_readable ON role;
      CREATE POLICY role_readable ON role FOR SELECT TO authenticated USING (true);

      DROP POLICY IF EXISTS permission_readable ON permission;
      CREATE POLICY permission_readable ON permission FOR SELECT TO authenticated USING (true);

      DROP POLICY IF EXISTS role_permission_readable ON role_permission;
      CREATE POLICY role_permission_readable ON role_permission FOR SELECT TO authenticated USING (true);

      -- platform_settings: Super Admin only (03_DATABASE_ARCHITECTURE.md
      -- Section 5.2: "Platform-owned tables are exempt from tenant-scoped
      -- RLS but remain protected by role-based policies restricting them
      -- to Super Admin context only").
      DROP POLICY IF EXISTS platform_settings_super_admin_only ON platform_settings;
      CREATE POLICY platform_settings_super_admin_only ON platform_settings FOR SELECT
        USING (current_user_is_super_admin());

      -- Task 1.8 RBAC extension: permission_group, permission_group_permission,
      -- user_permission_group. permission_group follows the same nullable-
      -- schoolId default/override visibility as feature_flag/notification_template
      -- (NULL = Platform default group, visible to everyone; set = a
      -- School's own custom group, visible only within that School).
      DROP POLICY IF EXISTS permission_group_tenant_isolation ON permission_group;
      CREATE POLICY permission_group_tenant_isolation ON permission_group FOR SELECT
        USING (
          school_id IS NULL
          OR school_id = current_user_school_id()
          OR current_user_is_super_admin()
        );

      -- permission_group_permission has no school_id of its own - visibility
      -- follows its parent permission_group's, via subquery.
      DROP POLICY IF EXISTS permission_group_permission_tenant_isolation ON permission_group_permission;
      CREATE POLICY permission_group_permission_tenant_isolation ON permission_group_permission FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM permission_group pg
            WHERE pg.id = permission_group_permission.permission_group_id
              AND (pg.school_id IS NULL OR pg.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      DROP POLICY IF EXISTS user_permission_group_tenant_isolation ON user_permission_group;
      CREATE POLICY user_permission_group_tenant_isolation ON user_permission_group FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      GRANT SELECT ON permission_group, permission_group_permission, user_permission_group TO authenticated;

      -- CRITICAL: RLS policies alone do not grant access - Postgres denies
      -- a role outright at the table-privilege level before RLS policies
      -- are even evaluated. Both are required together (discovered via
      -- real local testing, Task 1.6 - see task report). Never grant
      -- INSERT/UPDATE/DELETE here: Phase 1 has no write-path business
      -- logic yet, and granting only SELECT keeps the authenticated role
      -- read-only until a later task deliberately widens it per-table.
      GRANT SELECT ON
        school, branch, school_settings, user_account, user_role, user_session,
        audit_log_entry, file_reference, feature_flag, notification_template,
        role, permission, role_permission, platform_settings
        TO authenticated;

      -- Task 1.9: user_account.avatar_file_id -> file_reference.id FK,
      -- added via raw SQL rather than a Drizzle .references() call to
      -- avoid a circular TypeScript import (schema/identity.ts and
      -- schema/integrity.ts already reference each other the other
      -- direction) - see schema/identity.ts's docblock for the full
      -- explanation. ON DELETE SET NULL: deleting the underlying file
      -- (e.g., a storage cleanup) never cascades into deleting the user.
      ALTER TABLE user_account
        DROP CONSTRAINT IF EXISTS user_account_avatar_file_id_file_reference_id_fk;
      ALTER TABLE user_account
        ADD CONSTRAINT user_account_avatar_file_id_file_reference_id_fk
        FOREIGN KEY (avatar_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      -- Task 2.1: school.logo_file_id -> file_reference.id FK, identical
      -- circular-import workaround as avatar_file_id above (schema/platform.ts
      -- and schema/integrity.ts already reference each other the other
      -- direction).
      ALTER TABLE school
        DROP CONSTRAINT IF EXISTS school_logo_file_id_file_reference_id_fk;
      ALTER TABLE school
        ADD CONSTRAINT school_logo_file_id_file_reference_id_fk
        FOREIGN KEY (logo_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      -- Task 2.2: branch.logo_file_id -> file_reference.id FK, identical
      -- circular-import workaround.
      ALTER TABLE branch
        DROP CONSTRAINT IF EXISTS branch_logo_file_id_file_reference_id_fk;
      ALTER TABLE branch
        ADD CONSTRAINT branch_logo_file_id_file_reference_id_fk
        FOREIGN KEY (logo_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      -- Task 2.7: teacher.photo_file_id -> file_reference.id FK, identical
      -- circular-import workaround.
      ALTER TABLE teacher
        DROP CONSTRAINT IF EXISTS teacher_photo_file_id_file_reference_id_fk;
      ALTER TABLE teacher
        ADD CONSTRAINT teacher_photo_file_id_file_reference_id_fk
        FOREIGN KEY (photo_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      -- Task 2.8: student.photo_file_id and student_document.file_reference_id
      -- -> file_reference.id FKs, same circular-import workaround.
      ALTER TABLE student
        DROP CONSTRAINT IF EXISTS student_photo_file_id_file_reference_id_fk;
      ALTER TABLE student
        ADD CONSTRAINT student_photo_file_id_file_reference_id_fk
        FOREIGN KEY (photo_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      ALTER TABLE student_document
        DROP CONSTRAINT IF EXISTS student_document_file_reference_id_file_reference_id_fk;
      ALTER TABLE student_document
        ADD CONSTRAINT student_document_file_reference_id_file_reference_id_fk
        FOREIGN KEY (file_reference_id) REFERENCES file_reference(id) ON DELETE CASCADE;

      -- Task 2.9: parent.user_id -> user_account.id FK (the locked 1:1
      -- User Account relationship's linkage slot - see schema/parent.ts's
      -- docblock for why it's nullable and unpopulated for now), and
      -- parent.photo_file_id -> file_reference.id, same circular-import
      -- workaround as every prior module.
      ALTER TABLE parent
        DROP CONSTRAINT IF EXISTS parent_user_id_user_account_id_fk;
      ALTER TABLE parent
        ADD CONSTRAINT parent_user_id_user_account_id_fk
        FOREIGN KEY (user_id) REFERENCES user_account(id) ON DELETE SET NULL;

      ALTER TABLE parent
        DROP CONSTRAINT IF EXISTS parent_photo_file_id_file_reference_id_fk;
      ALTER TABLE parent
        ADD CONSTRAINT parent_photo_file_id_file_reference_id_fk
        FOREIGN KEY (photo_file_id) REFERENCES file_reference(id) ON DELETE SET NULL;

      -- user_preference: strictly own-row visibility, no School-wide
      -- visibility for any role (unlike every other table so far) -
      -- preferences are private to the individual, not a School-managed
      -- resource, so there is deliberately no current_user_school_id() OR
      -- clause here beyond the Super Admin escape hatch.
      DROP POLICY IF EXISTS user_preference_own_row_only ON user_preference;
      CREATE POLICY user_preference_own_row_only ON user_preference FOR SELECT
        USING (user_id = auth.uid() OR current_user_is_super_admin());

      GRANT SELECT ON user_preference TO authenticated;

      -- Task 2.3: academic_session - same school_id-scoped tenant
      -- isolation pattern as school/branch.
      DROP POLICY IF EXISTS academic_session_tenant_isolation ON academic_session;
      CREATE POLICY academic_session_tenant_isolation ON academic_session FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      GRANT SELECT ON academic_session TO authenticated;

      -- Task 2.4: class - same school_id-scoped tenant isolation pattern.
      DROP POLICY IF EXISTS class_tenant_isolation ON class;
      CREATE POLICY class_tenant_isolation ON class FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      GRANT SELECT ON class TO authenticated;

      -- Task 2.5: section - same school_id-scoped tenant isolation pattern.
      DROP POLICY IF EXISTS section_tenant_isolation ON section;
      CREATE POLICY section_tenant_isolation ON section FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      GRANT SELECT ON section TO authenticated;

      -- Task 2.6: subject - same school_id-scoped tenant isolation.
      DROP POLICY IF EXISTS subject_tenant_isolation ON subject;
      CREATE POLICY subject_tenant_isolation ON subject FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- subject_availability has no school_id of its own - visibility
      -- follows its parent subject's, via subquery (same pattern already
      -- used for permission_group_permission in Task 1.8).
      DROP POLICY IF EXISTS subject_availability_tenant_isolation ON subject_availability;
      CREATE POLICY subject_availability_tenant_isolation ON subject_availability FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM subject s
            WHERE s.id = subject_availability.subject_id
              AND (s.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON subject, subject_availability TO authenticated;

      -- Task 2.7: teacher - same school_id-scoped tenant isolation.
      DROP POLICY IF EXISTS teacher_tenant_isolation ON teacher;
      CREATE POLICY teacher_tenant_isolation ON teacher FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- teacher_subject has no school_id of its own - visibility follows
      -- its parent teacher's, via subquery (same pattern as
      -- subject_availability in Task 2.6).
      DROP POLICY IF EXISTS teacher_subject_tenant_isolation ON teacher_subject;
      CREATE POLICY teacher_subject_tenant_isolation ON teacher_subject FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM teacher t
            WHERE t.id = teacher_subject.teacher_id
              AND (t.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON teacher, teacher_subject TO authenticated;

      -- Task 2.8: student - same school_id-scoped tenant isolation.
      DROP POLICY IF EXISTS student_tenant_isolation ON student;
      CREATE POLICY student_tenant_isolation ON student FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- student_document has no school_id of its own - visibility follows
      -- its parent student's, via subquery (same pattern as
      -- teacher_subject/subject_availability).
      DROP POLICY IF EXISTS student_document_tenant_isolation ON student_document;
      CREATE POLICY student_document_tenant_isolation ON student_document FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM student st
            WHERE st.id = student_document.student_id
              AND (st.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON student, student_document TO authenticated;

      -- Task 2.9: parent - same school_id-scoped tenant isolation.
      DROP POLICY IF EXISTS parent_tenant_isolation ON parent;
      CREATE POLICY parent_tenant_isolation ON parent FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- student_guardian_relationship has no school_id of its own -
      -- visibility follows the parent's School, via subquery (same
      -- pattern as every other junction table so far). Branch-level
      -- scoping for Branch Head callers ("Parent records associated with
      -- Students in their permitted Branch scope," Task 2.9) is enforced
      -- at the Service layer via a join through student.branch_id, not
      -- here - RLS's job throughout this schema has consistently been
      -- School-level tenant isolation only, with finer-grained Branch
      -- scoping left to the application layer (the same division of
      -- responsibility already established for Subject/Teacher/Class).
      DROP POLICY IF EXISTS student_guardian_relationship_tenant_isolation ON student_guardian_relationship;
      CREATE POLICY student_guardian_relationship_tenant_isolation ON student_guardian_relationship FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM parent p
            WHERE p.id = student_guardian_relationship.parent_id
              AND (p.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON parent, student_guardian_relationship TO authenticated;

      -- Phase 3, Task 3.1: attendance_session - same school_id-scoped
      -- tenant isolation as every prior module.
      DROP POLICY IF EXISTS attendance_session_tenant_isolation ON attendance_session;
      CREATE POLICY attendance_session_tenant_isolation ON attendance_session FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- attendance_record has no school_id of its own - visibility
      -- follows its parent session's, via subquery (same pattern as
      -- every other junction/child table so far).
      DROP POLICY IF EXISTS attendance_record_tenant_isolation ON attendance_record;
      CREATE POLICY attendance_record_tenant_isolation ON attendance_record FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM attendance_session s
            WHERE s.id = attendance_record.attendance_session_id
              AND (s.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON attendance_session, attendance_record TO authenticated;

      -- Phase 3, Task 3.2: exam - same school_id-scoped tenant isolation.
      DROP POLICY IF EXISTS exam_tenant_isolation ON exam;
      CREATE POLICY exam_tenant_isolation ON exam FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS exam_result_tenant_isolation ON exam_result;
      CREATE POLICY exam_result_tenant_isolation ON exam_result FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM exam e
            WHERE e.id = exam_result.exam_id
              AND (e.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON exam, exam_result TO authenticated;

      -- homework - same pattern.
      DROP POLICY IF EXISTS homework_tenant_isolation ON homework;
      CREATE POLICY homework_tenant_isolation ON homework FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS homework_submission_tenant_isolation ON homework_submission;
      CREATE POLICY homework_submission_tenant_isolation ON homework_submission FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM homework h
            WHERE h.id = homework_submission.homework_id
              AND (h.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      GRANT SELECT ON homework, homework_submission TO authenticated;

      -- Phase 4: announcement, notification_event - same School-scoped
      -- tenant isolation as every prior module.
      DROP POLICY IF EXISTS announcement_tenant_isolation ON announcement;
      CREATE POLICY announcement_tenant_isolation ON announcement FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS notification_event_tenant_isolation ON notification_event;
      CREATE POLICY notification_event_tenant_isolation ON notification_event FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      -- notification_delivery_record has no school_id of its own -
      -- visibility follows its parent Event's School, via subquery (same
      -- pattern as every other junction/child table), PLUS each
      -- recipient can only ever see their OWN delivery records
      -- regardless of School match - a delivery record is inherently
      -- personal (it represents "was THIS user notified"), unlike every
      -- prior child table which was visible to any School-scoped caller.
      DROP POLICY IF EXISTS notification_delivery_record_tenant_isolation ON notification_delivery_record;
      CREATE POLICY notification_delivery_record_tenant_isolation ON notification_delivery_record FOR SELECT
        USING (
          recipient_user_id = auth.uid()
          OR current_user_is_super_admin()
          OR EXISTS (
            SELECT 1 FROM notification_event e
            WHERE e.id = notification_delivery_record.notification_event_id
              AND e.school_id = current_user_school_id()
          )
        );

      -- notification_template already has RLS from its own creation
      -- (Task 1.6) - re-asserting here is redundant but harmless; no
      -- change needed, so no policy block for it in this phase.

      GRANT SELECT ON announcement, notification_event, notification_delivery_record TO authenticated;

      -- Phase 5: fee_structure, fee_assignment, invoice, payment - same
      -- School-scoped tenant isolation as every prior module.
      DROP POLICY IF EXISTS fee_structure_tenant_isolation ON fee_structure;
      CREATE POLICY fee_structure_tenant_isolation ON fee_structure FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS fee_structure_item_tenant_isolation ON fee_structure_item;
      CREATE POLICY fee_structure_item_tenant_isolation ON fee_structure_item FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM fee_structure fs
            WHERE fs.id = fee_structure_item.fee_structure_id
              AND (fs.school_id = current_user_school_id() OR current_user_is_super_admin())
          )
        );

      DROP POLICY IF EXISTS fee_assignment_tenant_isolation ON fee_assignment;
      CREATE POLICY fee_assignment_tenant_isolation ON fee_assignment FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS invoice_tenant_isolation ON invoice;
      CREATE POLICY invoice_tenant_isolation ON invoice FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      DROP POLICY IF EXISTS payment_tenant_isolation ON payment;
      CREATE POLICY payment_tenant_isolation ON payment FOR SELECT
        USING (school_id = current_user_school_id() OR current_user_is_super_admin());

      GRANT SELECT ON fee_structure, fee_structure_item, fee_assignment, invoice, payment TO authenticated;

      -- Phase 6: saved_report_definition, dashboard_configuration - each
      -- artifact belongs to its creator (School-owned per the locked
      -- doc, but "belongs to the School/User that created it" - a
      -- creator's own saved report/dashboard config is personal, same
      -- pattern as notification_delivery_record, not visible to every
      -- School-scoped caller like most other tables).
      DROP POLICY IF EXISTS saved_report_definition_owner_isolation ON saved_report_definition;
      CREATE POLICY saved_report_definition_owner_isolation ON saved_report_definition FOR SELECT
        USING (
          user_id = auth.uid()
          OR current_user_is_super_admin()
        );

      DROP POLICY IF EXISTS dashboard_configuration_owner_isolation ON dashboard_configuration;
      CREATE POLICY dashboard_configuration_owner_isolation ON dashboard_configuration FOR SELECT
        USING (
          user_id = auth.uid()
          OR current_user_is_super_admin()
        );

      GRANT SELECT ON saved_report_definition, dashboard_configuration TO authenticated;

      -- Payment idempotency (Section 20, cited in this phase's
      -- Acceptance Criteria): a retried request carrying the same key
      -- must never create a second Payment. Partial index (WHERE key IS
      -- NOT NULL) so callers who omit a key never collide with each
      -- other - only actual key reuse within the same School is blocked.
      DROP INDEX IF EXISTS payment_school_idempotency_key_unique;
      CREATE UNIQUE INDEX payment_school_idempotency_key_unique
        ON payment (school_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL;

      -- CRITICAL structural constraint (03_DATABASE_ARCHITECTURE.md
      -- Section 9's guidance: use DB constraints for rules structural
      -- enough to express declaratively): "Only one Academic Session can
      -- be ACTIVE for a School at any time" (Task 2.3). A partial unique
      -- index enforces this atomically at the database level, closing the
      -- race-condition window that pure application-layer check-then-
      -- update logic would leave open under concurrent activation
      -- requests - the Service layer's transaction (deactivate old +
      -- activate new) is defense-in-depth, this index is the actual
      -- guarantee.
      DROP INDEX IF EXISTS academic_session_one_active_per_school;
      CREATE UNIQUE INDEX academic_session_one_active_per_school
        ON academic_session (school_id)
        WHERE status = 'active' AND is_deleted = false;
    `),
  );
  console.log("Core platform RLS policies applied successfully.");

  await closeDatabaseClient();
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
