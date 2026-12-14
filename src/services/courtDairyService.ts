/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court dairy service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the CourtDairyPreview type.
*/
export type CourtDairyPreview = {
  suitFileId: number;
  suitFileNo: string;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
};

/*
 * This function is used to define the CourtDairyRecord type.
*/
export type CourtDairyRecord = {
  dairyId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  paymentSeries: string;
  paymentNo: number;
  entryDate: string | null;
  caseStatus: string | null;
  remarks: string | null;
  caseStage: string | null;
  nextHearingDate: string | null;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
  status: string;
};

/*
 * This function is used to define the CourtDairyFormValues type.
*/
export type CourtDairyFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  paymentSeries: string;
  paymentNo: string;
  entryDate: string;
  caseStatus: string;
  remarks: string;
  caseStage: string;
  nextHearingDate: string;
  subscriberName: string;
  chitReference: string;
  memberAddress: string;
  sfDate: string;
  sfAmount: string;
};

export const CASE_STATUS_OPTIONS = ['Suit Filed', 'Decree', 'EP', 'SF'] as const;

/*
 * This function is used to define the emptyCourtDairyForm type.
*/
export const emptyCourtDairyForm = (): CourtDairyFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  paymentSeries: 'SFT',
  paymentNo: '',
  entryDate: new Date().toISOString().slice(0, 10),
  caseStatus: '',
  remarks: '',
  caseStage: '',
  nextHearingDate: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
});

/*
 * This function is used to define the recordToCourtDairyForm type.
*/
export const recordToCourtDairyForm = (record: CourtDairyRecord): CourtDairyFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  paymentSeries: record.paymentSeries || 'SFT',
  paymentNo: String(record.paymentNo ?? ''),
  entryDate: record.entryDate ? String(record.entryDate).slice(0, 10) : '',
  caseStatus: record.caseStatus ?? '',
  remarks: record.remarks ?? '',
  caseStage: record.caseStage ?? '',
  nextHearingDate: record.nextHearingDate ? String(record.nextHearingDate).slice(0, 10) : '',
  subscriberName: record.subscriberName ?? '',
  chitReference: record.chitReference ?? '',
  memberAddress: record.memberAddress ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
});

/*
 * This function is used to define the buildCourtDairyPayload type.
*/
export const buildCourtDairyPayload = (values: CourtDairyFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
  suitFileNo: values.suitFileNo.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'SFT',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  entryDate: values.entryDate || null,
  caseStatus: values.caseStatus.trim() || null,
  remarks: values.remarks.trim() || null,
  caseStage: values.caseStage.trim() || null,
  nextHearingDate: values.nextHearingDate || null,
  subscriberName: values.subscriberName.trim() || null,
  chitReference: values.chitReference.trim() || null,
  memberAddress: values.memberAddress.trim() || null,
  sfDate: values.sfDate || null,
  sfAmount: Number(values.sfAmount || 0),
});

export const courtDairyApi = {
  preview: (branchId: number, suitFileNo: string) =>
    api
      .get('/court-dairy/preview', { params: { branchId, suitFileNo } })
      .then((r) => unwrapApiData<CourtDairyPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/court-dairy', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: CourtDairyRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api.get(`/court-dairy/${id}`).then((r) => unwrapApiData<CourtDairyRecord>(r.data)),

  nextNumber: (branchId: number, series = 'SFT') =>
    api
      .get('/court-dairy/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/court-dairy', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/court-dairy/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/court-dairy/${id}`).then((r) => unwrapApiData(r.data)),
};