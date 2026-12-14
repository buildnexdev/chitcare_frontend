/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file receipt service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const SUIT_FILE_RECEIPT_MODES = [
  'Cash',
  'DD/Cheque',
  'RTGS/NEFT',
  'Transfer',
  'Adjustment',
] as const;

export const CHEQUE_MODES = new Set<string>(['DD/Cheque', 'RTGS/NEFT']);

/*
 * This function is used to define the SuitFileReceiptPreview type.
*/
export type SuitFileReceiptPreview = {
  groupMemberId: number;
  groupId: number;
  branchId: number;
  suitFileId: number | null;
  settlementAmount: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  subscriberCode: string | null;
  memberAddress: string | null;
  chitGroupCode: string | null;
  chitGroupName: string | null;
  payable: number;
  paid: number;
  paidUpto: string | null;
  lateAtCr: number;
  netDue: number;
  penalty: number;
};

/*
 * This function is used to define the SuitFileReceiptRecord type.
*/
export type SuitFileReceiptRecord = {
  receiptId: number;
  branchId: number;
  branchName: string | null;
  collectionBranchId: number | null;
  collectionBranchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  ticketNumber: string | null;
  groupMemberId: number | null;
  mode: string;
  trNo: string | null;
  trDate: string | null;
  subscriberName: string | null;
  receiptDate: string | null;
  receiptSeries: string | null;
  receiptNo: string | null;
  debitTo: string | null;
  adjustedFrom: string | null;
  receiptAmount: number;
  onAccount: number;
  totalCharges: number;
  reasons: string | null;
  chequeNumber: string | null;
  chequeDate: string | null;
  chequeBank: string | null;
  chequePlace: string | null;
  nonLocal: boolean;
  sameCheque: boolean;
  payable: number;
  paid: number;
  paidUpto: string | null;
  lpDate: string | null;
  lateAtCr: number;
  netDue: number;
  penalty: number;
  dfd: number;
  charge1Type: string | null;
  charge1Amount: number;
  charge2Type: string | null;
  charge2Amount: number;
  status: string;
};

/*
 * This function is used to define the SuitFileReceiptFormValues type.
*/
export type SuitFileReceiptFormValues = {
  branchId: string;
  collectionBranchId: string;
  mode: string;
  trNo: string;
  trDate: string;
  subscriberName: string;
  receiptDate: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  receiptSeries: string;
  receiptNo: string;
  debitTo: string;
  adjustedFrom: string;
  receiptAmount: string;
  onAccount: string;
  totalCharges: string;
  reasons: string;
  chequeNumber: string;
  chequeDate: string;
  chequeBank: string;
  chequePlace: string;
  nonLocal: boolean;
  sameCheque: boolean;
  payable: string;
  paid: string;
  paidUpto: string;
  lpDate: string;
  lateAtCr: string;
  netDue: string;
  penalty: string;
  dfd: string;
  charge1Type: string;
  charge1Amount: string;
  charge2Type: string;
  charge2Amount: string;
  memberAddress: string;
  chitGroupCode: string;
};

/*
 * This function is used to define the emptySuitFileReceiptForm type.
*/
export const emptySuitFileReceiptForm = (): SuitFileReceiptFormValues => ({
  branchId: '',
  collectionBranchId: '',
  mode: 'Cash',
  trNo: '',
  trDate: '',
  subscriberName: '',
  receiptDate: new Date().toISOString().slice(0, 10),
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  receiptSeries: 'SFR',
  receiptNo: '',
  debitTo: '',
  adjustedFrom: '',
  receiptAmount: '0',
  onAccount: '0',
  totalCharges: '0',
  reasons: '',
  chequeNumber: '',
  chequeDate: '',
  chequeBank: '',
  chequePlace: '',
  nonLocal: false,
  sameCheque: false,
  payable: '0',
  paid: '0',
  paidUpto: '',
  lpDate: '',
  lateAtCr: '0',
  netDue: '0',
  penalty: '0',
  dfd: '0',
  charge1Type: '',
  charge1Amount: '0',
  charge2Type: '',
  charge2Amount: '0',
  memberAddress: '',
  chitGroupCode: '',
});

/*
 * This function is used to define the recordToSuitFileReceiptForm type.
*/
export const recordToSuitFileReceiptForm = (
  record: SuitFileReceiptRecord
): SuitFileReceiptFormValues => ({
  branchId: String(record.branchId || ''),
  collectionBranchId:
    record.collectionBranchId != null ? String(record.collectionBranchId) : String(record.branchId || ''),
  mode: record.mode || 'Cash',
  trNo: record.trNo ?? '',
  trDate: record.trDate ? String(record.trDate).slice(0, 10) : '',
  subscriberName: record.subscriberName ?? '',
  receiptDate: record.receiptDate ? String(record.receiptDate).slice(0, 10) : '',
  groupId: record.groupId != null ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId != null ? String(record.groupMemberId) : '',
  receiptSeries: record.receiptSeries ?? 'SFR',
  receiptNo: record.receiptNo ?? '',
  debitTo: record.debitTo ?? '',
  adjustedFrom: record.adjustedFrom ?? '',
  receiptAmount: String(record.receiptAmount ?? 0),
  onAccount: String(record.onAccount ?? 0),
  totalCharges: String(record.totalCharges ?? 0),
  reasons: record.reasons ?? '',
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  chequeBank: record.chequeBank ?? '',
  chequePlace: record.chequePlace ?? '',
  nonLocal: Boolean(record.nonLocal),
  sameCheque: Boolean(record.sameCheque),
  payable: String(record.payable ?? 0),
  paid: String(record.paid ?? 0),
  paidUpto: record.paidUpto ?? '',
  lpDate: record.lpDate ? String(record.lpDate).slice(0, 10) : '',
  lateAtCr: String(record.lateAtCr ?? 0),
  netDue: String(record.netDue ?? 0),
  penalty: String(record.penalty ?? 0),
  dfd: String(record.dfd ?? 0),
  charge1Type: record.charge1Type ?? '',
  charge1Amount: String(record.charge1Amount ?? 0),
  charge2Type: record.charge2Type ?? '',
  charge2Amount: String(record.charge2Amount ?? 0),
  memberAddress: '',
  chitGroupCode: record.groupCode ?? '',
});

/*
 * This function is used to define the buildSuitFileReceiptPayload type.
*/
export const buildSuitFileReceiptPayload = (values: SuitFileReceiptFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  collectionBranchId: values.collectionBranchId
    ? Number(values.collectionBranchId)
    : values.branchId
      ? Number(values.branchId)
      : null,
  mode: values.mode.trim() || 'Cash',
  trNo: values.trNo.trim() || null,
  trDate: values.trDate || null,
  subscriberName: values.subscriberName.trim() || null,
  receiptDate: values.receiptDate || null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  receiptSeries: values.receiptSeries.trim() || null,
  receiptNo: values.receiptNo.trim() || null,
  debitTo: values.debitTo.trim() || null,
  adjustedFrom: values.adjustedFrom.trim() || null,
  receiptAmount: Number(values.receiptAmount || 0),
  onAccount: Number(values.onAccount || 0),
  totalCharges: Number(values.totalCharges || 0),
  reasons: values.reasons.trim() || null,
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  chequeBank: values.chequeBank.trim() || null,
  chequePlace: values.chequePlace.trim() || null,
  nonLocal: values.nonLocal,
  sameCheque: values.sameCheque,
  payable: Number(values.payable || 0),
  paid: Number(values.paid || 0),
  paidUpto: values.paidUpto.trim() || null,
  lpDate: values.lpDate || null,
  lateAtCr: Number(values.lateAtCr || 0),
  netDue: Number(values.netDue || 0),
  penalty: Number(values.penalty || 0),
  dfd: Number(values.dfd || 0),
  charge1Type: values.charge1Type.trim() || null,
  charge1Amount: Number(values.charge1Amount || 0),
  charge2Type: values.charge2Type.trim() || null,
  charge2Amount: Number(values.charge2Amount || 0),
});

export const suitFileReceiptApi = {
  modes: () =>
    api.get('/suit-file-receipts/modes').then((r) => unwrapApiData<string[]>(r.data)),

  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/suit-file-receipts/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<SuitFileReceiptPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-receipts', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileReceiptRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/suit-file-receipts/${id}`)
      .then((r) => unwrapApiData<SuitFileReceiptRecord>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-receipts', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-receipts/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-receipts/${id}`).then((r) => unwrapApiData(r.data)),
};