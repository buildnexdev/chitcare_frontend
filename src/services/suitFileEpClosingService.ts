/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep closing service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuitFileEpClosingPreview type.
*/
export type SuitFileEpClosingPreview = {
  suitFileId: number | null;
  suitFileNo: string | null;
  epNo: string;
  epDate: string | null;
  epClaimAmount: number;
  paidAmount: number;
  balance: number;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
};

/*
 * This function is used to define the SuitFileEpClosingRecord type.
*/
export type SuitFileEpClosingRecord = {
  closingId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  epNo: string | null;
  closingDate: string | null;
  subSeqFilingDate: string | null;
  remarks: string | null;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  epDate: string | null;
  epClaimAmount: number;
  paidAmount: number;
  balance: number;
  status: string;
};

/*
 * This function is used to define the SuitFileEpClosingFormValues type.
*/
export type SuitFileEpClosingFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  epNo: string;
  closingDate: string;
  subSeqFilingDate: string;
  remarks: string;
  subscriberName: string;
  memberAddress: string;
  chitReference: string;
  sfDate: string;
  sfAmount: string;
  epDate: string;
  epClaimAmount: string;
  paidAmount: string;
  balance: string;
};

/*
 * This function is used to define the emptySuitFileEpClosingForm type.
*/
export const emptySuitFileEpClosingForm = (): SuitFileEpClosingFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  epNo: '',
  closingDate: new Date().toISOString().slice(0, 10),
  subSeqFilingDate: '',
  remarks: '',
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
  epDate: '',
  epClaimAmount: '0',
  paidAmount: '0',
  balance: '0',
});

/*
 * This function is used to define the recordToSuitFileEpClosingForm type.
*/
export const recordToSuitFileEpClosingForm = (
  record: SuitFileEpClosingRecord
): SuitFileEpClosingFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  epNo: record.epNo ?? '',
  closingDate: record.closingDate ? String(record.closingDate).slice(0, 10) : '',
  subSeqFilingDate: record.subSeqFilingDate ? String(record.subSeqFilingDate).slice(0, 10) : '',
  remarks: record.remarks ?? '',
  subscriberName: record.subscriberName ?? '',
  memberAddress: record.memberAddress ?? '',
  chitReference: record.chitReference ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
  epDate: record.epDate ? String(record.epDate).slice(0, 10) : '',
  epClaimAmount: String(record.epClaimAmount ?? 0),
  paidAmount: String(record.paidAmount ?? 0),
  balance: String(record.balance ?? 0),
});

/*
 * This function is used to define the buildSuitFileEpClosingPayload type.
*/
export const buildSuitFileEpClosingPayload = (values: SuitFileEpClosingFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
  suitFileNo: values.suitFileNo.trim() || null,
  epNo: values.epNo.trim() || null,
  closingDate: values.closingDate || null,
  subSeqFilingDate: values.subSeqFilingDate || null,
  remarks: values.remarks.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  memberAddress: values.memberAddress.trim() || null,
  chitReference: values.chitReference.trim() || null,
  sfDate: values.sfDate || null,
  sfAmount: Number(values.sfAmount || 0),
  epDate: values.epDate || null,
  epClaimAmount: Number(values.epClaimAmount || 0),
  paidAmount: Number(values.paidAmount || 0),
  balance: Number(values.balance || 0),
});

export const suitFileEpClosingApi = {
  preview: (branchId: number, epNo: string) =>
    api
      .get('/suit-file-ep-closings/preview', { params: { branchId, epNo } })
      .then((r) => unwrapApiData<SuitFileEpClosingPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-ep-closings', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileEpClosingRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/suit-file-ep-closings/${id}`)
      .then((r) => unwrapApiData<SuitFileEpClosingRecord>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-ep-closings', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-ep-closings/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-ep-closings/${id}`).then((r) => unwrapApiData(r.data)),
};