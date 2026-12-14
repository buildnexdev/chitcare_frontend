/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file expense service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuitFileExpensePreview type.
*/
export type SuitFileExpensePreview = {
  suitFileId: number;
  suitFileNo: string;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
};

/*
 * This function is used to define the SuitFileExpenseRecord type.
*/
export type SuitFileExpenseRecord = {
  expenseId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  paymentSeries: string;
  paymentNo: number;
  expenseDate: string | null;
  vakalatFee: number;
  courtFee: number;
  petitionFee: number;
  processFee: number;
  typingCharges: number;
  advocateFee: number;
  miscExpenses: number;
  advertisementFee: number;
  beta: number;
  totalAmount: number;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
  status: string;
};

/*
 * This function is used to define the SuitFileExpenseFormValues type.
*/
export type SuitFileExpenseFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  paymentSeries: string;
  paymentNo: string;
  expenseDate: string;
  vakalatFee: string;
  courtFee: string;
  petitionFee: string;
  processFee: string;
  typingCharges: string;
  advocateFee: string;
  miscExpenses: string;
  advertisementFee: string;
  beta: string;
  totalAmount: string;
  subscriberName: string;
  chitReference: string;
  memberAddress: string;
  sfDate: string;
  sfAmount: string;
};

export const FEE_FIELD_KEYS = [
  'vakalatFee',
  'courtFee',
  'petitionFee',
  'processFee',
  'typingCharges',
  'advocateFee',
  'miscExpenses',
  'advertisementFee',
  'beta',
] as const;

/*
 * This function is used to define the sumSuitFileExpenseFees type.
*/
export const sumSuitFileExpenseFees = (values: Pick<SuitFileExpenseFormValues, (typeof FEE_FIELD_KEYS)[number]>) =>
  FEE_FIELD_KEYS.reduce((total, key) => total + Number(values[key] || 0), 0);

/*
 * This function is used to define the emptySuitFileExpenseForm type.
*/
export const emptySuitFileExpenseForm = (): SuitFileExpenseFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  paymentSeries: 'SFE',
  paymentNo: '',
  expenseDate: new Date().toISOString().slice(0, 10),
  vakalatFee: '0',
  courtFee: '0',
  petitionFee: '0',
  processFee: '0',
  typingCharges: '0',
  advocateFee: '0',
  miscExpenses: '0',
  advertisementFee: '0',
  beta: '0',
  totalAmount: '0',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
});

/*
 * This function is used to define the recordToSuitFileExpenseForm type.
*/
export const recordToSuitFileExpenseForm = (
  record: SuitFileExpenseRecord
): SuitFileExpenseFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  paymentSeries: record.paymentSeries || 'SFE',
  paymentNo: String(record.paymentNo ?? ''),
  expenseDate: record.expenseDate ? String(record.expenseDate).slice(0, 10) : '',
  vakalatFee: String(record.vakalatFee ?? 0),
  courtFee: String(record.courtFee ?? 0),
  petitionFee: String(record.petitionFee ?? 0),
  processFee: String(record.processFee ?? 0),
  typingCharges: String(record.typingCharges ?? 0),
  advocateFee: String(record.advocateFee ?? 0),
  miscExpenses: String(record.miscExpenses ?? 0),
  advertisementFee: String(record.advertisementFee ?? 0),
  beta: String(record.beta ?? 0),
  totalAmount: String(record.totalAmount ?? 0),
  subscriberName: record.subscriberName ?? '',
  chitReference: record.chitReference ?? '',
  memberAddress: record.memberAddress ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
});

/*
 * This function is used to define the buildSuitFileExpensePayload type.
*/
export const buildSuitFileExpensePayload = (values: SuitFileExpenseFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
  suitFileNo: values.suitFileNo.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'SFE',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  expenseDate: values.expenseDate || null,
  vakalatFee: Number(values.vakalatFee || 0),
  courtFee: Number(values.courtFee || 0),
  petitionFee: Number(values.petitionFee || 0),
  processFee: Number(values.processFee || 0),
  typingCharges: Number(values.typingCharges || 0),
  advocateFee: Number(values.advocateFee || 0),
  miscExpenses: Number(values.miscExpenses || 0),
  advertisementFee: Number(values.advertisementFee || 0),
  beta: Number(values.beta || 0),
  totalAmount: sumSuitFileExpenseFees(values),
  subscriberName: values.subscriberName.trim() || null,
  chitReference: values.chitReference.trim() || null,
  memberAddress: values.memberAddress.trim() || null,
  sfDate: values.sfDate || null,
  sfAmount: Number(values.sfAmount || 0),
});

export const suitFileExpenseApi = {
  preview: (branchId: number, suitFileNo: string) =>
    api
      .get('/suit-file-expenses/preview', { params: { branchId, suitFileNo } })
      .then((r) => unwrapApiData<SuitFileExpensePreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-expenses', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileExpenseRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api.get(`/suit-file-expenses/${id}`).then((r) => unwrapApiData<SuitFileExpenseRecord>(r.data)),

  nextNumber: (branchId: number, series = 'SFE') =>
    api
      .get('/suit-file-expenses/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-expenses', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-expenses/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-expenses/${id}`).then((r) => unwrapApiData(r.data)),
};