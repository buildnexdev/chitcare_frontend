/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file decree service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuitFileDecreePreview type.
*/
export type SuitFileDecreePreview = {
  suitFileId: number;
  suitFileNo: string;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
};

/*
 * This function is used to define the SuitFileDecreeRecord type.
*/
export type SuitFileDecreeRecord = {
  decreeId: number;
  branchId: number;
  branchName: string | null;
  chitGroupId: number | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  principalAmount: number;
  decreeAmount: number;
  interestBefore: number;
  interestAfter: number;
  decreeDate: string | null;
  courtFee: number;
  advocateFee: number;
  processFee: number;
  typingCharges: number;
  stampsMisc: number;
  advertisement: number;
  decreeCost: number;
  interestAmount: number;
  claimAmount: number;
  noOfDays: number;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  status: string;
};

/*
 * This function is used to define the SuitFileDecreeFormValues type.
*/
export type SuitFileDecreeFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  principalAmount: string;
  decreeAmount: string;
  interestBefore: string;
  interestAfter: string;
  decreeDate: string;
  courtFee: string;
  advocateFee: string;
  processFee: string;
  typingCharges: string;
  stampsMisc: string;
  advertisement: string;
  subscriberName: string;
  memberAddress: string;
  chitReference: string;
  sfDate: string;
  sfAmount: string;
};

export const AWARD_FEE_FIELD_KEYS = [
  'courtFee',
  'advocateFee',
  'processFee',
  'typingCharges',
  'stampsMisc',
  'advertisement',
] as const;

/*
 * This function is used to define the sumAwardDecreeFees type.
*/
export const sumAwardDecreeFees = (
  values: Pick<SuitFileDecreeFormValues, (typeof AWARD_FEE_FIELD_KEYS)[number]>
) => AWARD_FEE_FIELD_KEYS.reduce((total, key) => total + Number(values[key] || 0), 0);

/*
 * This function is used to define the daysBetween type.
*/
const daysBetween = (fromDate: string, toDate: string) => {
  if (!fromDate || !toDate) return 0;
  const from = new Date(fromDate);
  const to = new Date(toDate);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  const diff = Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : 0;
};

/*
 * This function is used to define the computeDecreeSummary type.
*/
export const computeDecreeSummary = (values: SuitFileDecreeFormValues) => {
  const decreeAmount = Number(values.decreeAmount || 0);
  const interestBefore = Number(values.interestBefore || 0);
  const interestAfter = Number(values.interestAfter || 0);
  const decreeCost = sumAwardDecreeFees(values);
  const interestAmount = interestBefore + interestAfter;
  const claimAmount = decreeAmount + decreeCost;
  const noOfDays = daysBetween(values.sfDate, values.decreeDate);
  return { decreeAmount, decreeCost, interestAmount, claimAmount, noOfDays };
};

/*
 * This function is used to define the emptySuitFileDecreeForm type.
*/
export const emptySuitFileDecreeForm = (): SuitFileDecreeFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  principalAmount: '',
  decreeAmount: '',
  interestBefore: '0',
  interestAfter: '0',
  decreeDate: new Date().toISOString().slice(0, 10),
  courtFee: '0',
  advocateFee: '0',
  processFee: '0',
  typingCharges: '0',
  stampsMisc: '0',
  advertisement: '0',
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
});

/*
 * This function is used to define the recordToSuitFileDecreeForm type.
*/
export const recordToSuitFileDecreeForm = (record: SuitFileDecreeRecord): SuitFileDecreeFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  principalAmount: String(record.principalAmount ?? ''),
  decreeAmount: String(record.decreeAmount ?? ''),
  interestBefore: String(record.interestBefore ?? 0),
  interestAfter: String(record.interestAfter ?? 0),
  decreeDate: record.decreeDate ? String(record.decreeDate).slice(0, 10) : '',
  courtFee: String(record.courtFee ?? 0),
  advocateFee: String(record.advocateFee ?? 0),
  processFee: String(record.processFee ?? 0),
  typingCharges: String(record.typingCharges ?? 0),
  stampsMisc: String(record.stampsMisc ?? 0),
  advertisement: String(record.advertisement ?? 0),
  subscriberName: record.subscriberName ?? '',
  memberAddress: record.memberAddress ?? '',
  chitReference: record.chitReference ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
});

/*
 * This function is used to define the buildSuitFileDecreePayload type.
*/
export const buildSuitFileDecreePayload = (values: SuitFileDecreeFormValues) => {
  const summary = computeDecreeSummary(values);
  return {
    branchId: values.branchId ? Number(values.branchId) : null,
    suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
    suitFileNo: values.suitFileNo.trim() || null,
    principalAmount: Number(values.principalAmount || 0),
    decreeAmount: Number(values.decreeAmount || 0),
    interestBefore: Number(values.interestBefore || 0),
    interestAfter: Number(values.interestAfter || 0),
    decreeDate: values.decreeDate || null,
    courtFee: Number(values.courtFee || 0),
    advocateFee: Number(values.advocateFee || 0),
    processFee: Number(values.processFee || 0),
    typingCharges: Number(values.typingCharges || 0),
    stampsMisc: Number(values.stampsMisc || 0),
    advertisement: Number(values.advertisement || 0),
    decreeCost: summary.decreeCost,
    interestAmount: summary.interestAmount,
    claimAmount: summary.claimAmount,
    noOfDays: summary.noOfDays,
    subscriberName: values.subscriberName.trim() || null,
    memberAddress: values.memberAddress.trim() || null,
    chitReference: values.chitReference.trim() || null,
    sfDate: values.sfDate || null,
    sfAmount: Number(values.sfAmount || 0),
  };
};

export const suitFileDecreeApi = {
  preview: (branchId: number, suitFileNo: string) =>
    api
      .get('/suit-file-decrees/preview', { params: { branchId, suitFileNo } })
      .then((r) => unwrapApiData<SuitFileDecreePreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-decrees', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileDecreeRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api.get(`/suit-file-decrees/${id}`).then((r) => unwrapApiData<SuitFileDecreeRecord>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-decrees', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-decrees/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-decrees/${id}`).then((r) => unwrapApiData(r.data)),
};