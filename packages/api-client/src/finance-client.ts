export interface FeeStructureItemData {
  id: string;
  feeStructureId: string;
  categoryName: string;
  amount: string;
  displayOrder: number;
}

export interface FeeStructureData {
  id: string;
  schoolId: string;
  branchId: string | null;
  classId: string | null;
  academicSessionId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface FeeAssignmentData {
  id: string;
  schoolId: string;
  branchId: string;
  feeStructureId: string;
  studentId: string;
  academicSessionId: string;
  totalAmount: string;
  createdAt: string;
  isDeleted: boolean;
}

export interface InvoiceData {
  id: string;
  schoolId: string;
  branchId: string;
  feeAssignmentId: string;
  invoiceNumber: string;
  amount: string;
  dueDate: string;
  status: "unpaid" | "partially_paid" | "paid" | "cancelled";
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface PaymentData {
  id: string;
  schoolId: string;
  branchId: string;
  invoiceId: string;
  amount: string;
  paymentMethod: "cash" | "card" | "bank_transfer" | "upi" | "cheque" | "online" | "other";
  paymentDate: string;
  referenceNumber: string | null;
  notes: string | null;
  idempotencyKey: string | null;
  createdAt: string;
}

export interface FeeStructureListResponse {
  items: FeeStructureData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
export interface InvoiceListResponse {
  items: InvoiceData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
export interface PaymentListResponse {
  items: PaymentData[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export class FinanceApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "FinanceApiClientError";
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...options });
  const json = await response.json();
  if (!response.ok || !json.success) {
    const error = json.error ?? { code: "INTERNAL_ERROR", message: "Request failed." };
    throw new FinanceApiClientError(error.code, error.message, error.fields);
  }
  return json.data as T;
}

export function createFinanceApiClient(apiBaseUrl: string) {
  const jsonHeaders = { "Content-Type": "application/json" };

  return {
    listFeeStructures: (params: { page?: number; pageSize?: number; branchId?: string } = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<FeeStructureListResponse>(
        `${apiBaseUrl}/api/v1/finance/fee-structures?${search.toString()}`,
      );
    },
    getFeeStructure: (id: string) =>
      request<{ structure: FeeStructureData; items: FeeStructureItemData[] }>(
        `${apiBaseUrl}/api/v1/finance/fee-structures/${id}`,
      ),
    createFeeStructure: (input: Record<string, unknown>) =>
      request<{ structure: FeeStructureData; items: FeeStructureItemData[] }>(
        `${apiBaseUrl}/api/v1/finance/fee-structures`,
        { method: "POST", headers: jsonHeaders, body: JSON.stringify(input) },
      ),
    archiveFeeStructure: (id: string) =>
      request<FeeStructureData>(`${apiBaseUrl}/api/v1/finance/fee-structures/${id}/archive`, {
        method: "POST",
      }),
    restoreFeeStructure: (id: string) =>
      request<FeeStructureData>(`${apiBaseUrl}/api/v1/finance/fee-structures/${id}/restore`, {
        method: "POST",
      }),

    assignFee: (feeStructureId: string, studentId: string) =>
      request<FeeAssignmentData>(`${apiBaseUrl}/api/v1/finance/fee-assignments`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ feeStructureId, studentId }),
      }),
    getStudentFeeAssignments: (studentId: string) =>
      request<FeeAssignmentData[]>(
        `${apiBaseUrl}/api/v1/finance/students/${studentId}/fee-assignments`,
      ),

    listInvoices: (
      params: { page?: number; pageSize?: number; status?: string; studentId?: string } = {},
    ) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<InvoiceListResponse>(
        `${apiBaseUrl}/api/v1/finance/invoices?${search.toString()}`,
      );
    },
    getInvoice: (id: string) => request<InvoiceData>(`${apiBaseUrl}/api/v1/finance/invoices/${id}`),
    createInvoice: (input: { feeAssignmentId: string; amount: number; dueDate: string }) =>
      request<InvoiceData>(`${apiBaseUrl}/api/v1/finance/invoices`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify(input),
      }),
    archiveInvoice: (id: string) =>
      request<InvoiceData>(`${apiBaseUrl}/api/v1/finance/invoices/${id}/archive`, {
        method: "POST",
      }),
    restoreInvoice: (id: string) =>
      request<InvoiceData>(`${apiBaseUrl}/api/v1/finance/invoices/${id}/restore`, {
        method: "POST",
      }),
    getInvoicePayments: (id: string) =>
      request<PaymentData[]>(`${apiBaseUrl}/api/v1/finance/invoices/${id}/payments`),
    getStudentInvoices: (studentId: string) =>
      request<InvoiceData[]>(`${apiBaseUrl}/api/v1/finance/students/${studentId}/invoices`),

    listPayments: (params: { page?: number; pageSize?: number; invoiceId?: string } = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
      }
      return request<PaymentListResponse>(
        `${apiBaseUrl}/api/v1/finance/payments?${search.toString()}`,
      );
    },
    recordPayment: (input: {
      invoiceId: string;
      amount: number;
      paymentMethod: string;
      paymentDate: string;
      referenceNumber?: string | undefined;
      notes?: string | undefined;
      idempotencyKey?: string | undefined;
    }) =>
      request<{ payment: PaymentData; wasAlreadyRecorded: boolean }>(
        `${apiBaseUrl}/api/v1/finance/payments`,
        {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify(input),
        },
      ),
  };
}

export type FinanceApiClient = ReturnType<typeof createFinanceApiClient>;
