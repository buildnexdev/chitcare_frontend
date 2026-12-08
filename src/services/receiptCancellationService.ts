import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type ReceiptLookupRecord = {
  receiptId: number;
  receiptNumber: string;
  receiptDate: string | null;
  subscriberName: string;
  subscriberCode: string;
  chitGroupName: string;
  ticketNumber: string;
  paymentMode: string;
  transactionReference: string;
  receiptAmount: number;
  status: 'Active' | 'Cancelled';
};

export type ReceiptCancellationRecord = {
  cancellationId: number;
  receiptId: number | null;
  branchId?: number | null;
  branchName?: string | null;
  receiptNumber: string;
  receiptSeries?: string | null;
  receiptDate: string | null;
  subscriberName: string;
  groupCode?: string | null;
  ticketNumber?: string | null;
  mode?: string | null;
  receiptAmount?: number;
  cancellationDate: string | null;
  cancellationReason: string;
  additionalRemarks: string;
  requestedBy: number | null;
  requestedByName: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  cancellationStatus: 'Pending' | 'Cancelled';
};

export type ReceiptCancellationLookups = {
  cancellationReasons: string[];
  approvalStatuses: string[];
  cancellationStatuses: string[];
  employees: Array<{ userId: number; fullName: string; employeeCode: string | null }>;
};

export type ReceiptCancellationFormValues = {
  receiptId: string;
  receiptNumber: string;
  receiptDate: string;
  subscriberName: string;
  subscriberCode: string;
  chitGroupName: string;
  ticketNumber: string;
  paymentMode: string;
  transactionReference: string;
  receiptAmount: string;
  cancellationDate: string;
  cancellationReason: string;
  additionalRemarks: string;
  requestedBy: string;
  approvedBy: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  cancellationStatus: 'Pending' | 'Cancelled';
};

export const emptyReceiptCancellationForm = (): ReceiptCancellationFormValues => ({
  receiptId: '',
  receiptNumber: '',
  receiptDate: '',
  subscriberName: '',
  subscriberCode: '',
  chitGroupName: '',
  ticketNumber: '',
  paymentMode: '',
  transactionReference: '',
  receiptAmount: '',
  cancellationDate: new Date().toISOString().slice(0, 10),
  cancellationReason: 'Wrong Amount',
  additionalRemarks: '',
  requestedBy: '',
  approvedBy: '',
  approvalStatus: 'Pending',
  cancellationStatus: 'Pending',
});

export const receiptCancellationApi = {
  list: (
    options: {
      page?: number;
      pageSize?: number;
      search?: string;
      branchId?: number;
      groupCode?: string;
      mode?: string;
      dateFrom?: string;
      dateTo?: string;
      receiptSeries?: string;
      receiptNoFrom?: string;
      receiptNoTo?: string;
    } = {}
  ) =>
    api.get('/receipt-cancellation', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: ReceiptCancellationRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  lookups: () =>
    api
      .get('/receipt-cancellation/lookups')
      .then((response) => unwrapApiData<ReceiptCancellationLookups>(response.data)),

  searchReceipts: (search?: string) =>
    api
      .get('/receipt-cancellation/receipts', { params: { search: search || undefined } })
      .then((response) => unwrapApiData<{ data: ReceiptLookupRecord[] }>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/receipt-cancellation', payload)
      .then((response) => unwrapApiData<{ cancellationId: number }>(response.data)),
};
