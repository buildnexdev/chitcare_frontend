/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the sub ref payment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SubRefPaymentRecord type.
*/
export type SubRefPaymentRecord = {
  paymentId: number;
  branchId: number;
  branchName: string | null;
  refundId: number | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  paymentSeries: string;
  paymentNo: number;
  paymentDate: string | null;
  accountId: number | null;
  accountName: string | null;
  narration: string | null;
  amount: number;
  chequeNumber: string | null;
  chequeDate: string | null;
  memberAddress: string | null;
  payable: number | null;
  paid: number | null;
  netPayable: number | null;
  status: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the SubRefPaymentPreview type.
*/
export type SubRefPaymentPreview = {
  refundId: number;
  branchId: number;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  memberAddress: string | null;
  payable: number;
  paid: number;
  netPayable: number;
};

/*
 * This function is used to define the SubRefPaymentFormValues type.
*/
export type SubRefPaymentFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  subscriberName: string;
  paymentSeries: string;
  paymentNo: string;
  paymentDate: string;
  accountId: string;
  accountName: string;
  narration: string;
  amount: string;
  chequeNumber: string;
  chequeDate: string;
  memberAddress: string;
  payable: string;
  paid: string;
  netPayable: string;
};

/*
 * This function is used to define the emptySubRefPaymentForm type.
*/
export const emptySubRefPaymentForm = (): SubRefPaymentFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  subscriberName: '',
  paymentSeries: 'SREF',
  paymentNo: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  narration: '',
  amount: '',
  chequeNumber: '',
  chequeDate: '',
  memberAddress: '',
  payable: '0',
  paid: '0',
  netPayable: '0',
});

/*
 * This function is used to define the recordToSubRefPaymentForm type.
*/
export const recordToSubRefPaymentForm = (
  record: SubRefPaymentRecord
): SubRefPaymentFormValues => ({
  branchId: record.branchId ? String(record.branchId) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  subscriberName: record.subscriberName ?? '',
  paymentSeries: record.paymentSeries || 'SREF',
  paymentNo: String(record.paymentNo ?? ''),
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  narration: record.narration ?? '',
  amount: String(record.amount ?? ''),
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  memberAddress: record.memberAddress ?? '',
  payable: String(record.payable ?? 0),
  paid: String(record.paid ?? 0),
  netPayable: String(record.netPayable ?? 0),
});

/*
 * This function is used to define the buildSubRefPaymentPayload type.
*/
export const buildSubRefPaymentPayload = (values: SubRefPaymentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'SREF',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  narration: values.narration.trim() || null,
  amount: Number(values.amount || 0),
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
});

export const subRefPaymentApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/sub-ref-payments', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SubRefPaymentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (paymentId: number) =>
    api
      .get(`/sub-ref-payments/${paymentId}`)
      .then((response) => unwrapApiData<SubRefPaymentRecord>(response.data)),

  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/sub-ref-payments/preview', { params: { branchId, groupId, ticketNumber } })
      .then((response) => unwrapApiData<SubRefPaymentPreview>(response.data)),

  nextNumber: (branchId: number, series = 'SREF') =>
    api
      .get('/sub-ref-payments/next-number', { params: { branchId, series } })
      .then(
        (response) =>
          unwrapApiData<{ paymentSeries: string; paymentNo: number }>(response.data)
      ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/sub-ref-payments', payload)
      .then((response) => unwrapApiData<{ paymentId: number }>(response.data)),

  update: (paymentId: number, payload: Record<string, unknown>) =>
    api
      .put(`/sub-ref-payments/${paymentId}`, payload)
      .then((response) => unwrapApiData<{ paymentId: number }>(response.data)),

  remove: (paymentId: number) =>
    api
      .delete(`/sub-ref-payments/${paymentId}`)
      .then((response) => unwrapApiData<{ paymentId: number; status: string }>(response.data)),
};
