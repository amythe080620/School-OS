export interface TeacherData {
  id: string;
  schoolId: string;
  branchId: string;
  teacherCode: string;
  employeeId: string;
  fullName: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  mobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  qualification: string | null;
  experienceYears: number | null;
  joiningDate: string | null;
  designation: string | null;
  department: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface TeacherSubjectMappingData {
  id: string;
  teacherId: string;
  subjectId: string;
  academicSessionId: string;
  createdAt: string;
}

export interface TeacherListResponse {
  items: TeacherData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListTeachersParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  branchId?: string | undefined;
  department?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "fullName" | "joiningDate" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class TeacherApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "TeacherApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new TeacherApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createTeacherApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listTeachers: (params: ListTeachersParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<TeacherListResponse>(`${apiBaseUrl}/api/v1/teachers?${search.toString()}`);
    },

    getTeacher: (id: string) => request<TeacherData>(`${apiBaseUrl}/api/v1/teachers/${id}`),

    createTeacher: (input: Record<string, unknown>) =>
      request<TeacherData>(`${apiBaseUrl}/api/v1/teachers`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateTeacher: (id: string, input: Record<string, unknown>) =>
      request<TeacherData>(`${apiBaseUrl}/api/v1/teachers/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveTeacher: (id: string) =>
      request<TeacherData>(`${apiBaseUrl}/api/v1/teachers/${id}/archive`, { method: "POST" }),

    restoreTeacher: (id: string) =>
      request<TeacherData>(`${apiBaseUrl}/api/v1/teachers/${id}/restore`, { method: "POST" }),

    setTeacherStatus: (id: string, status: "active" | "inactive") =>
      request<TeacherData>(`${apiBaseUrl}/api/v1/teachers/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),

    uploadTeacherPhoto: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("photo", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/teachers/${id}/photo`, {
        method: "POST",
        body: formData,
      });
    },

    getTeacherSubjects: (id: string) =>
      request<TeacherSubjectMappingData[]>(`${apiBaseUrl}/api/v1/teachers/${id}/subjects`),

    addTeacherSubject: (id: string, subjectId: string, academicSessionId: string) =>
      request<TeacherSubjectMappingData>(`${apiBaseUrl}/api/v1/teachers/${id}/subjects`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ subjectId, academicSessionId }),
      }),

    removeTeacherSubject: (id: string, subjectId: string, academicSessionId: string) =>
      request<{ removed: true }>(`${apiBaseUrl}/api/v1/teachers/${id}/subjects`, {
        method: "DELETE",
        headers: jsonHeaders,
        body: JSON.stringify({ subjectId, academicSessionId }),
      }),
  };
}

export type TeacherApiClient = ReturnType<typeof createTeacherApiClient>;
