/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the credit balance return service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the CreditBalanceReturnRecord type.
*/
export type CreditBalanceReturnRecord = {
  returnId: number;
  branchId: number;
  branchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  paidTo: string;
  paymentSeries: string;
  paymentNo: number;
  paymentDate: string | null;
  accountId: number | null;
  accountName: string | null;
  narration: string | null;
  amount: number;
  chequeNumber: string | null;
  chequeDate: string | null;
  adjTo: string | null;
  payable: number;
  paid: number;
  netPayable: number;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the CreditBalanceReturnFormValues type.
*/
export type CreditBalanceReturnFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  paidTo: string;
  paymentSeries: string;
  paymentNo: string;
  paymentDate: string;
  accountId: string;
  accountName: string;
  narration: string;
  amount: string;
  chequeNumber: string;
  chequeDate: string;
  adjTo: string;
  payable: string;
  paid: string;
  netPayable: string;
  memberAddress: string;
};

/*
 * This function is used to define the emptyCreditBalanceReturnForm type.
*/
export const emptyCreditBalanceReturnForm = (): CreditBalanceReturnFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  paidTo: '',
  paymentSeries: 'CBR',
  paymentNo: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  narration: '',
  amount: '',
  chequeNumber: '',
  chequeDate: '',
  adjTo: '',
  payable: '0',
  paid: '0',
  netPayable: '0',
  memberAddress: '',
});

/*
 * This function is used to define the recordToCreditBalanceReturnForm type.
*/
export const recordToCreditBalanceReturnForm = (
  record: CreditBalanceReturnRecord
): CreditBalanceReturnFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  paidTo: record.paidTo ?? '',
  paymentSeries: record.paymentSeries || 'CBR',
  paymentNo: String(record.paymentNo ?? ''),
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  narration: record.narration ?? '',
  amount: String(record.amount ?? ''),
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  adjTo: record.adjTo ?? '',
  payable: String(record.payable ?? 0),
  paid: String(record.paid ?? 0),
  netPayable: String(record.netPayable ?? 0),
  memberAddress: record.memberAddress ?? '',
});

/*
 * This function is used to define the buildCreditBalanceReturnPayload type.
*/
export const buildCreditBalanceReturnPayload = (values: CreditBalanceReturnFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  paidTo: values.paidTo.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'CBR',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  narration: values.narration.trim() || null,
  amount: Number(values.amount || 0),
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  adjTo: values.adjTo.trim() || null,
  payable: Number(values.payable || 0),
  paid: Number(values.paid || 0),
  netPayable: Number(values.netPayable || 0),
});

export const creditBalanceReturnApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/credit-balance-returns', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: CreditBalanceReturnRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api
      .get(`/credit-balance-returns/${id}`)
      .then((r) => unwrapApiData<CreditBalanceReturnRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/credit-balance-returns/preview', {
        params: { branchId, groupId, ticketNumber },
      })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  nextNumber: (branchId: number, series = 'CBR') =>
    api
      .get('/credit-balance-returns/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/credit-balance-returns', payload)
      .then((r) => unwrapApiData<{ returnId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/credit-balance-returns/${id}`, payload)
      .then((r) => unwrapApiData<{ returnId: number }>(r.data)),
  remove: (id: number) =>
    api
      .delete(`/credit-balance-returns/${id}`)
      .then((r) => unwrapApiData<{ returnId: number }>(r.data)),
};