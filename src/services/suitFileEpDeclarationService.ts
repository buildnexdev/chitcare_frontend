/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep declaration service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuitFileEpDeclarationPreview type.
*/
export type SuitFileEpDeclarationPreview = {
  suitFileId: number;
  suitFileNo: string;
  subscriberName: string | null;
  chitReference: string | null;
  memberAddress: string | null;
  sfDate: string | null;
  sfAmount: number;
  epFiledCount: number;
  decreeDate: string | null;
  decreeAmt: number;
  decreeCost: number;
  interestAmt: number;
  decreeAmountInfo: string | null;
  totalInterest: number;
  noOfDays: number;
};

/*
 * This function is used to define the SuitFileEpDeclarationRecord type.
*/
export type SuitFileEpDeclarationRecord = {
  epId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  epNo: string | null;
  epDate: string | null;
  decreeAmt: number;
  decreeCost: number;
  interestAmt: number;
  totalAmt: number;
  lessPayment: number;
  lessInterest: number;
  balance: number;
  courtFee: number;
  advocateFee: number;
  typingCharges: number;
  stampsMisc: number;
  epCost: number;
  totalEpClaim: number;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  epFiledCount: number;
  decreeDate: string | null;
  decreeAmountInfo: string | null;
  totalInterest: number;
  noOfDays: number;
  status: string;
};

/*
 * This function is used to define the SuitFileEpDeclarationFormValues type.
*/
export type SuitFileEpDeclarationFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  epNo: string;
  epDate: string;
  decreeAmt: string;
  decreeCost: string;
  interestAmt: string;
  totalAmt: string;
  lessPayment: string;
  lessInterest: string;
  balance: string;
  courtFee: string;
  advocateFee: string;
  typingCharges: string;
  stampsMisc: string;
  epCost: string;
  totalEpClaim: string;
  subscriberName: string;
  memberAddress: string;
  chitReference: string;
  sfDate: string;
  sfAmount: string;
  epFiledCount: string;
  decreeDate: string;
  decreeAmountInfo: string;
  totalInterest: string;
  noOfDays: string;
};

export const EP_AWARD_FEE_KEYS = [
  'courtFee',
  'advocateFee',
  'typingCharges',
  'stampsMisc',
] as const;

/*
 * This function is used to define the num type.
*/
const num = (value: string) => Number(value || 0);

/*
 * This function is used to define the computeEpDeclarationAmounts type.
*/
export const computeEpDeclarationAmounts = (
  values: Pick<
    SuitFileEpDeclarationFormValues,
    | 'decreeAmt'
    | 'decreeCost'
    | 'interestAmt'
    | 'lessPayment'
    | 'lessInterest'
    | (typeof EP_AWARD_FEE_KEYS)[number]
  >
) => {
  const totalAmt = num(values.decreeAmt) + num(values.decreeCost) + num(values.interestAmt);
  const balance = totalAmt - num(values.lessPayment) - num(values.lessInterest);
  const epCost = EP_AWARD_FEE_KEYS.reduce((sum, key) => sum + num(values[key]), 0);
  const totalEpClaim = balance + epCost;
  return { totalAmt, balance, epCost, totalEpClaim };
};

/*
 * This function is used to define the emptySuitFileEpDeclarationForm type.
*/
export const emptySuitFileEpDeclarationForm = (): SuitFileEpDeclarationFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  epNo: '',
  epDate: new Date().toISOString().slice(0, 10),
  decreeAmt: '0',
  decreeCost: '0',
  interestAmt: '0',
  totalAmt: '0',
  lessPayment: '0',
  lessInterest: '0',
  balance: '0',
  courtFee: '0',
  advocateFee: '0',
  typingCharges: '0',
  stampsMisc: '0',
  epCost: '0',
  totalEpClaim: '0',
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
  epFiledCount: '0',
  decreeDate: '',
  decreeAmountInfo: '',
  totalInterest: '0',
  noOfDays: '0',
});

/*
 * This function is used to define the recordToSuitFileEpDeclarationForm type.
*/
export const recordToSuitFileEpDeclarationForm = (
  record: SuitFileEpDeclarationRecord
): SuitFileEpDeclarationFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  epNo: record.epNo ?? '',
  epDate: record.epDate ? String(record.epDate).slice(0, 10) : '',
  decreeAmt: String(record.decreeAmt ?? 0),
  decreeCost: String(record.decreeCost ?? 0),
  interestAmt: String(record.interestAmt ?? 0),
  totalAmt: String(record.totalAmt ?? 0),
  lessPayment: String(record.lessPayment ?? 0),
  lessInterest: String(record.lessInterest ?? 0),
  balance: String(record.balance ?? 0),
  courtFee: String(record.courtFee ?? 0),
  advocateFee: String(record.advocateFee ?? 0),
  typingCharges: String(record.typingCharges ?? 0),
  stampsMisc: String(record.stampsMisc ?? 0),
  epCost: String(record.epCost ?? 0),
  totalEpClaim: String(record.totalEpClaim ?? 0),
  subscriberName: record.subscriberName ?? '',
  memberAddress: record.memberAddress ?? '',
  chitReference: record.chitReference ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
  epFiledCount: String(record.epFiledCount ?? 0),
  decreeDate: record.decreeDate ? String(record.decreeDate).slice(0, 10) : '',
  decreeAmountInfo: record.decreeAmountInfo ?? '',
  totalInterest: String(record.totalInterest ?? 0),
  noOfDays: String(record.noOfDays ?? 0),
});

/*
 * This function is used to define the buildSuitFileEpDeclarationPayload type.
*/
export const buildSuitFileEpDeclarationPayload = (values: SuitFileEpDeclarationFormValues) => {
  const amounts = computeEpDeclarationAmounts(values);
  return {
    branchId: values.branchId ? Number(values.branchId) : null,
    suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
    suitFileNo: values.suitFileNo.trim() || null,
    epNo: values.epNo.trim() || null,
    epDate: values.epDate || null,
    decreeAmt: num(values.decreeAmt),
    decreeCost: num(values.decreeCost),
    interestAmt: num(values.interestAmt),
    totalAmt: amounts.totalAmt,
    lessPayment: num(values.lessPayment),
    lessInterest: num(values.lessInterest),
    balance: amounts.balance,
    courtFee: num(values.courtFee),
    advocateFee: num(values.advocateFee),
    typingCharges: num(values.typingCharges),
    stampsMisc: num(values.stampsMisc),
    epCost: amounts.epCost,
    totalEpClaim: amounts.totalEpClaim,
    subscriberName: values.subscriberName.trim() || null,
    memberAddress: values.memberAddress.trim() || null,
    chitReference: values.chitReference.trim() || null,
    sfDate: values.sfDate || null,
    sfAmount: num(values.sfAmount),
    epFiledCount: values.epFiledCount ? Number(values.epFiledCount) : 0,
    decreeDate: values.decreeDate || null,
    decreeAmountInfo: values.decreeAmountInfo.trim() || null,
    totalInterest: num(values.totalInterest),
    noOfDays: values.noOfDays ? Number(values.noOfDays) : 0,
  };
};

export const suitFileEpDeclarationApi = {
  preview: (branchId: number, suitFileNo: string) =>
    api
      .get('/suit-file-ep-declarations/preview', { params: { branchId, suitFileNo } })
      .then((r) => unwrapApiData<SuitFileEpDeclarationPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-ep-declarations', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileEpDeclarationRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/suit-file-ep-declarations/${id}`)
      .then((r) => unwrapApiData<SuitFileEpDeclarationRecord>(r.data)),

  nextNumber: (branchId: number) =>
    api
      .get('/suit-file-ep-declarations/next-number', { params: { branchId } })
      .then((r) => unwrapApiData<{ epNo: string }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-ep-declarations', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-ep-declarations/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-ep-declarations/${id}`).then((r) => unwrapApiData(r.data)),
};