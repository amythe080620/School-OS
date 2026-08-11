export {
  createAuthApiClient,
  ApiClientError,
  type AuthApiClient,
  type SessionInfo,
} from "./auth-client";
export {
  AuthProvider,
  useAuth,
  useIsAuthenticated,
  useHasPermission,
  type AuthState,
  type AuthContextValue,
} from "./auth-provider";
export { RequireAuth } from "./require-auth-guard";
export { createRbacApiClient, type RbacApiClient, type MyPermissionsResponse } from "./rbac-client";
export { PermissionGuard, RequirePermissionPage } from "./permission-guard";
export { DynamicMenu, type MenuItem } from "./dynamic-menu";
export {
  createProfileApiClient,
  ProfileApiClientError,
  type ProfileApiClient,
  type ProfileData,
  type PreferencesData,
  type SessionListItem,
  type ActivityItem,
} from "./profile-client";
export {
  createSchoolApiClient,
  SchoolApiClientError,
  type SchoolApiClient,
  type SchoolData,
  type SchoolSettingsData,
  type SchoolListResponse,
  type ListSchoolsParams,
} from "./school-client";
export {
  createBranchApiClient,
  BranchApiClientError,
  type BranchApiClient,
  type BranchData,
  type BranchListResponse,
  type ListBranchesParams,
} from "./branch-client";
export {
  createAcademicSessionApiClient,
  AcademicSessionApiClientError,
  type AcademicSessionApiClient,
  type AcademicSessionData,
  type AcademicSessionListResponse,
  type ListAcademicSessionsParams,
} from "./academic-session-client";
export {
  createClassApiClient,
  ClassApiClientError,
  type ClassApiClient,
  type ClassData,
  type ClassListResponse,
  type ListClassesParams,
} from "./class-client";
export {
  createSectionApiClient,
  SectionApiClientError,
  type SectionApiClient,
  type SectionData,
  type SectionListResponse,
  type ListSectionsParams,
} from "./section-client";
export {
  createSubjectApiClient,
  SubjectApiClientError,
  type SubjectApiClient,
  type SubjectData,
  type SubjectAvailabilityData,
  type SubjectListResponse,
  type ListSubjectsParams,
} from "./subject-client";
export {
  createTeacherApiClient,
  TeacherApiClientError,
  type TeacherApiClient,
  type TeacherData,
  type TeacherSubjectMappingData,
  type TeacherListResponse,
  type ListTeachersParams,
} from "./teacher-client";
export {
  createStudentApiClient,
  StudentApiClientError,
  type StudentApiClient,
  type StudentData,
  type StudentDocumentData,
  type StudentListResponse,
  type ListStudentsParams,
} from "./student-client";
export {
  createParentApiClient,
  ParentApiClientError,
  type ParentApiClient,
  type ParentData,
  type StudentGuardianRelationshipData,
  type ParentListResponse,
  type ListParentsParams,
} from "./parent-client";
export {
  createUserApiClient,
  UserApiClientError,
  type UserApiClient,
  type UserData,
  type UserRoleData,
  type UserListResponse,
  type ListUsersParams,
} from "./user-client";
export {
  createAttendanceApiClient,
  AttendanceApiClientError,
  type AttendanceApiClient,
  type AttendanceSessionData,
  type AttendanceRecordData,
  type AttendanceStudentHistoryEntry,
  type AttendanceSessionListResponse,
  type ListAttendanceSessionsParams,
  type MarkAttendanceEntryInput,
} from "./attendance-client";
export {
  createExamApiClient,
  ExamApiClientError,
  type ExamApiClient,
  type ExamData,
  type ExamResultData,
  type StudentExamResultEntry,
  type ExamListResponse,
  type ListExamsParams,
} from "./exam-client";
export {
  createHomeworkApiClient,
  HomeworkApiClientError,
  type HomeworkApiClient,
  type HomeworkData,
  type HomeworkSubmissionData,
  type StudentHomeworkSubmissionEntry,
  type HomeworkListResponse,
  type ListHomeworkParams,
} from "./homework-client";
export {
  createAnnouncementApiClient,
  AnnouncementApiClientError,
  type AnnouncementApiClient,
  type AnnouncementData,
  type AnnouncementListResponse,
  type ListAnnouncementsParams,
} from "./announcement-client";
export {
  createNotificationApiClient,
  NotificationApiClientError,
  type NotificationApiClient,
  type NotificationEventData,
  type NotificationDeliveryData,
  type NotificationListResponse,
} from "./notification-client";
export {
  createFinanceApiClient,
  FinanceApiClientError,
  type FinanceApiClient,
  type FeeStructureData,
  type FeeStructureItemData,
  type FeeAssignmentData,
  type InvoiceData,
  type PaymentData,
  type FeeStructureListResponse,
  type InvoiceListResponse,
  type PaymentListResponse,
} from "./finance-client";
export {
  createReportingApiClient,
  ReportingApiClientError,
  type ReportingApiClient,
  type DashboardSummary,
  type StudentReportRow,
  type AttendanceReportData,
  type AcademicReportData,
  type FeeReportData,
  type TeacherReportRow,
  type SavedReportData,
  type DashboardConfigData,
} from "./reporting-client";
