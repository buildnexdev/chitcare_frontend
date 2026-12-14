/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file settlement service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuitFileSettlementPreview type.
*/
export type SuitFileSettlementPreview = {
  suitFileId: number;
  suitFileNo: string;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
  decreeDate: string | null;
  decreeAmount: number;
  intAsOnDecree: number;
  interestAsOnEp: number;
  totalInterest: number;
  noOfDays: number;
};

/*
 * This function is used to define the SuitFileSettlementRecord type.
*/
export type SuitFileSettlementRecord = {
  settlementId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  settleDate: string | null;
  settleType: string;
  settleAmount: number;
  authorizedBy: string | null;
  remarks: string | null;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  decreeDate: string | null;
  decreeAmount: number;
  intAsOnDecree: number;
  interestAsOnEp: number;
  totalInterest: number;
  noOfDays: number;
  status: string;
};

/*
 * This function is used to define the SuitFileSettlementFormValues type.
*/
export type SuitFileSettlementFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  settleDate: string;
  settleType: string;
  settleAmount: string;
  authorizedBy: string;
  remarks: string;
  subscriberName: string;
  memberAddress: string;
  chitReference: string;
  sfDate: string;
  sfAmount: string;
  decreeDate: string;
  decreeAmount: string;
  intAsOnDecree: string;
  interestAsOnEp: string;
  totalInterest: string;
  noOfDays: string;
};

export const SETTLE_TYPE_OPTIONS = ['Normal', 'Forced'] as const;

/*
 * This function is used to define the emptySuitFileSettlementForm type.
*/
export const emptySuitFileSettlementForm = (): SuitFileSettlementFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  settleDate: new Date().toISOString().slice(0, 10),
  settleType: 'Normal',
  settleAmount: '0',
  authorizedBy: '',
  remarks: '',
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
  decreeDate: '',
  decreeAmount: '0',
  intAsOnDecree: '0',
  interestAsOnEp: '0',
  totalInterest: '0',
  noOfDays: '0',
});

/*
 * This function is used to define the recordToSuitFileSettlementForm type.
*/
export const recordToSuitFileSettlementForm = (
  record: SuitFileSettlementRecord
): SuitFileSettlementFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  settleDate: record.settleDate ? String(record.settleDate).slice(0, 10) : '',
  settleType: record.settleType || 'Normal',
  settleAmount: String(record.settleAmount ?? 0),
  authorizedBy: record.authorizedBy ?? '',
  remarks: record.remarks ?? '',
  subscriberName: record.subscriberName ?? '',
  memberAddress: record.memberAddress ?? '',
  chitReference: record.chitReference ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
  decreeDate: record.decreeDate ? String(record.decreeDate).slice(0, 10) : '',
  decreeAmount: String(record.decreeAmount ?? 0),
  intAsOnDecree: String(record.intAsOnDecree ?? 0),
  interestAsOnEp: String(record.interestAsOnEp ?? 0),
  totalInterest: String(record.totalInterest ?? 0),
  noOfDays: String(record.noOfDays ?? 0),
});

/*
 * This function is used to define the buildSuitFileSettlementPayload type.
*/
export const buildSuitFileSettlementPayload = (values: SuitFileSettlementFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
  suitFileNo: values.suitFileNo.trim() || null,
  settleDate: values.settleDate || null,
  settleType: values.settleType.trim() || 'Normal',
  settleAmount: Number(values.settleAmount || 0),
  authorizedBy: values.authorizedBy.trim() || null,
  remarks: values.remarks.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  memberAddress: values.memberAddress.trim() || null,
  chitReference: values.chitReference.trim() || null,
  sfDate: values.sfDate || null,
  sfAmount: Number(values.sfAmount || 0),
  decreeDate: values.decreeDate || null,
  decreeAmount: Number(values.decreeAmount || 0),
  intAsOnDecree: Number(values.intAsOnDecree || 0),
  interestAsOnEp: Number(values.interestAsOnEp || 0),
  totalInterest: Number(values.totalInterest || 0),
  noOfDays: values.noOfDays ? Number(values.noOfDays) : 0,
});

export const suitFileSettlementApi = {
  preview: (branchId: number, suitFileNo: string) =>
    api
      .get('/suit-file-settlements/preview', { params: { branchId, suitFileNo } })
      .then((r) => unwrapApiData<SuitFileSettlementPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-settlements', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileSettlementRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/suit-file-settlements/${id}`)
      .then((r) => unwrapApiData<SuitFileSettlementRecord>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-settlements', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-settlements/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-settlements/${id}`).then((r) => unwrapApiData(r.data)),
};