import { getDatabaseClient, schema } from "@school-os/database";

/**
 * Auth audit trail (09_SECURITY_GUIDE.md Section 21: "every authentication
 * event - success and failure - ... is audit-logged without exception").
 * Writes to audit_log_entry (03_DATABASE_ARCHITECTURE.md Section 3.11),
 * the same table every other module's audit trail uses - auth events are
 * not a special case architecturally, consistent with
 * 04_API_STANDARDS.md Section 23's "notifications are not a special case"
 * precedent applied here to audit logging.
 *
 * schoolId is nullable and genuinely null for pre-tenant-resolution events
 * (e.g., a failed login before any user_account is matched) - these are
 * Platform-level entries per 03_DATABASE_ARCHITECTURE.md Section 3.11's
 * ownership note, not an omission.
 */

export type AuthAuditAction =
  | "login_success"
  | "login_failure"
  | "logout"
  | "magic_link_requested"
  | "password_reset_requested"
  | "password_reset_completed"
  | "email_verified"
  | "session_refreshed"
  | "session_refresh_reuse_detected"
  | "role_assigned"
  | "role_revoked"
  | "permission_group_assigned"
  | "permission_group_revoked"
  | "profile_updated"
  | "avatar_updated"
  | "password_changed"
  | "preferences_updated"
  | "session_terminated"
  | "school_created"
  | "school_updated"
  | "school_archived"
  | "school_restored"
  | "school_logo_updated"
  | "school_settings_updated"
  | "branch_created"
  | "branch_updated"
  | "branch_archived"
  | "branch_restored"
  | "branch_status_changed"
  | "branch_logo_updated"
  | "academic_session_created"
  | "academic_session_updated"
  | "academic_session_activated"
  | "academic_session_closed"
  | "academic_session_archived"
  | "academic_session_restored"
  | "class_created"
  | "class_updated"
  | "class_status_changed"
  | "class_archived"
  | "class_restored"
  | "section_created"
  | "section_updated"
  | "section_status_changed"
  | "section_archived"
  | "section_restored"
  | "subject_created"
  | "subject_updated"
  | "subject_status_changed"
  | "subject_archived"
  | "subject_restored"
  | "subject_availability_added"
  | "subject_availability_removed"
  | "teacher_created"
  | "teacher_updated"
  | "teacher_status_changed"
  | "teacher_photo_updated"
  | "teacher_archived"
  | "teacher_restored"
  | "teacher_subject_added"
  | "teacher_subject_removed"
  | "student_admitted"
  | "student_updated"
  | "student_status_changed"
  | "student_photo_updated"
  | "student_archived"
  | "student_restored"
  | "student_document_added"
  | "student_document_removed"
  | "parent_created"
  | "parent_updated"
  | "parent_status_changed"
  | "parent_photo_updated"
  | "parent_archived"
  | "parent_restored"
  | "parent_student_relationship_added"
  | "user_invited"
  | "user_updated"
  | "user_activated"
  | "user_deactivated"
  | "attendance_marked"
  | "attendance_record_updated"
  | "attendance_session_archived"
  | "attendance_session_restored"
  | "exam_created"
  | "exam_updated"
  | "exam_archived"
  | "exam_restored"
  | "exam_results_recorded"
  | "homework_assigned"
  | "homework_updated"
  | "homework_archived"
  | "homework_restored"
  | "homework_submission_updated"
  | "announcement_created"
  | "announcement_updated"
  | "announcement_archived"
  | "announcement_restored"
  | "fee_structure_created"
  | "fee_structure_updated"
  | "fee_structure_archived"
  | "fee_structure_restored"
  | "fee_assigned"
  | "invoice_created"
  | "invoice_archived"
  | "invoice_restored"
  | "payment_recorded";

export async function recordAuthAuditEntry(params: {
  action: AuthAuditAction;
  actorUserId?: string;
  schoolId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const db = getDatabaseClient();

  await db.insert(schema.auditLogEntry).values({
    schoolId: params.schoolId ?? null,
    actorUserId: params.actorUserId ?? null,
    action: params.action,
    entityType: "auth_session",
    metadata: params.metadata ?? null,
  });
}
