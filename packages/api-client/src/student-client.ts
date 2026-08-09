export interface StudentData {
  id: string;
  schoolId: string;
  branchId: string;
  academicSessionId: string;
  classId: string;
  sectionId: string;
  admissionNumber: string;
  rollNumber: string | null;
  firstName: string;
  lastName: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  bloodGroup: string | null;
  nationalId: string | null;
  mobileNumber: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianMobile: string | null;
  guardianEmail: string | null;
  photoFileId: string | null;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface StudentDocumentData {
  id: string;
  studentId: string;
  fileReferenceId: string;
  documentType: string | null;
  createdAt: string;
}

export interface StudentListResponse {
  items: StudentData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListStudentsParams {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  status?: string | undefined;
  branchId?: string | undefined;
  classId?: string | undefined;
  sectionId?: string | undefined;
  academicSessionId?: string | undefined;
  includeArchived?: boolean | undefined;
  sortBy?: "firstName" | "admissionNumber" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export class StudentApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "StudentApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new StudentApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createStudentApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listStudents: (params: ListStudentsParams = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<StudentListResponse>(`${apiBaseUrl}/api/v1/students?${search.toString()}`);
    },

    getStudent: (id: string) => request<StudentData>(`${apiBaseUrl}/api/v1/students/${id}`),

    createStudent: (input: Record<string, unknown>) =>
      request<StudentData>(`${apiBaseUrl}/api/v1/students`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    updateStudent: (id: string, input: Record<string, unknown>) =>
      request<StudentData>(`${apiBaseUrl}/api/v1/students/${id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),

    archiveStudent: (id: string) =>
      request<StudentData>(`${apiBaseUrl}/api/v1/students/${id}/archive`, { method: "POST" }),

    restoreStudent: (id: string) =>
      request<StudentData>(`${apiBaseUrl}/api/v1/students/${id}/restore`, { method: "POST" }),

    setStudentStatus: (id: string, status: "active" | "inactive") =>
      request<StudentData>(`${apiBaseUrl}/api/v1/students/${id}/status`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      }),

    uploadStudentPhoto: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("photo", file);
      return request<{ fileReferenceId: string }>(`${apiBaseUrl}/api/v1/students/${id}/photo`, {
        method: "POST",
        body: formData,
      });
    },

    getStudentDocuments: (id: string) =>
      request<StudentDocumentData[]>(`${apiBaseUrl}/api/v1/students/${id}/documents`),

    uploadStudentDocument: (id: string, file: File, documentType?: string) => {
      const formData = new FormData();
      formData.append("document", file);
      if (documentType) formData.append("documentType", documentType);
      return request<{ documentId: string; fileReferenceId: string }>(
        `${apiBaseUrl}/api/v1/students/${id}/documents`,
        { method: "POST", body: formData },
      );
    },
  };
}

export type StudentApiClient = ReturnType<typeof createStudentApiClient>;
