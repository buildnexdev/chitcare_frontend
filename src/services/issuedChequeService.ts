/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the issued cheque service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const ISSUED_CHEQUE_STATUSES = [
  'To be deposited',
  'Post dated',
  'Deposited',
  'To be Cleared',
  'Cleared',
  'Returned',
] as const;

/*
 * This function is used to define the IssuedChequeRecord type.
*/
export type IssuedChequeRecord = {
  issuedChequeId: number;
  branchId: number;
  branchName: string | null;
  bankAccountId: number | null;
  bankAccountName: string | null;
  bankName: string | null;
  placeName: string | null;
  subscriberName: string | null;
  groupId: number | null;
  groupCode: string | null;
  ticketNumber: string | null;
  chequeNumber: string;
  chequeDate: string | null;
  amount: number;
  chequeStatus: string;
  statusDate: string | null;
  prevStatus: string | null;
  remarks: string | null;
  recordStatus: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the IssuedChequeFormValues type.
*/
export type IssuedChequeFormValues = {
  branchId: string;
  bankAccountId: string;
  bankAccountName: string;
  bankName: string;
  placeName: string;
  subscriberName: string;
  groupId: string;
  ticketNumber: string;
  chequeNumber: string;
  chequeDate: string;
  amount: string;
  chequeStatus: string;
  statusDate: string;
  remarks: string;
};

/*
 * This function is used to define the emptyIssuedChequeForm type.
*/
export const emptyIssuedChequeForm = (): IssuedChequeFormValues => ({
  branchId: '',
  bankAccountId: '',
  bankAccountName: '',
  bankName: '',
  placeName: '',
  subscriberName: '',
  groupId: '',
  ticketNumber: '',
  chequeNumber: '',
  chequeDate: new Date().toISOString().slice(0, 10),
  amount: '',
  chequeStatus: 'To be deposited',
  statusDate: new Date().toISOString().slice(0, 10),
  remarks: '',
});

/*
 * This function is used to define the recordToIssuedChequeForm type.
*/
export const recordToIssuedChequeForm = (
  record: IssuedChequeRecord
): IssuedChequeFormValues => ({
  branchId: record.branchId ? String(record.branchId) : '',
  bankAccountId: record.bankAccountId ? String(record.bankAccountId) : '',
  bankAccountName: record.bankAccountName ?? '',
  bankName: record.bankName ?? '',
  placeName: record.placeName ?? '',
  subscriberName: record.subscriberName ?? '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  amount: String(record.amount ?? ''),
  chequeStatus: record.chequeStatus || 'To be deposited',
  statusDate: record.statusDate
    ? String(record.statusDate).slice(0, 10)
    : new Date().toISOString().slice(0, 10),
  remarks: record.remarks ?? '',
});

/*
 * This function is used to define the buildIssuedChequePayload type.
*/
export const buildIssuedChequePayload = (values: IssuedChequeFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  bankAccountId: values.bankAccountId ? Number(values.bankAccountId) : null,
  bankAccountName: values.bankAccountName.trim() || null,
  bankName: values.bankName.trim() || null,
  placeName: values.placeName.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  amount: Number(values.amount || 0),
  chequeStatus: values.chequeStatus || 'To be deposited',
  statusDate: values.statusDate || null,
  remarks: values.remarks.trim() || null,
});

export const issuedChequeApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/issued-cheques', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: IssuedChequeRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (id: number) =>
    api
      .get(`/issued-cheques/${id}`)
      .then((response) => unwrapApiData<IssuedChequeRecord>(response.data)),

  byNumber: (branchId: number, chequeNumber: string) =>
    api
      .get('/issued-cheques/by-number', { params: { branchId, chequeNumber } })
      .then((response) => unwrapApiData<IssuedChequeRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/issued-cheques', payload)
      .then((response) => unwrapApiData<{ issuedChequeId: number }>(response.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/issued-cheques/${id}`, payload)
      .then((response) => unwrapApiData<{ issuedChequeId: number }>(response.data)),

  updateStatus: (payload: {
    branchId: number;
    chequeNumber: string;
    chequeStatus: string;
    statusDate?: string;
  }) =>
    api
      .patch('/issued-cheques/update-status', payload)
      .then(
        (response) =>
          unwrapApiData<{
            issuedChequeId: number;
            chequeNumber: string;
            chequeStatus: string;
          }>(response.data)
      ),

  remove: (id: number) =>
    api
      .delete(`/issued-cheques/${id}`)
      .then(
        (response) =>
          unwrapApiData<{ issuedChequeId: number; status: string }>(response.data)
      ),
};
