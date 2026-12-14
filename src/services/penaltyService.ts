/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the penalty service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the PenaltyRecord type.
*/
export type PenaltyRecord = {
  penaltyId: number;
  branchId: number;
  branchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  memberName: string;
  transactionDate: string | null;
  paymentSeries: string;
  paymentNo: number;
  noticeType: string | null;
  noticeDate: string | null;
  bankCharge: number;
  prlAmount: number;
  othersAmount: number;
  ucplAmount: number;
  mrclAmount: number;
  totalAmount: number;
  previousCharges: number;
  memberAddress: string | null;
  enrollmentDate: string | null;
  transactionType: string;
  status: string;
};

/*
 * This function is used to define the PenaltyFormValues type.
*/
export type PenaltyFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  memberName: string;
  transactionDate: string;
  paymentSeries: string;
  paymentNo: string;
  noticeType: string;
  noticeDate: string;
  bankCharge: string;
  prlAmount: string;
  othersAmount: string;
  ucplAmount: string;
  mrclAmount: string;
  totalAmount: string;
  previousCharges: string;
  memberAddress: string;
  enrollmentDate: string;
};

/*
 * This function is used to define the emptyPenaltyForm type.
*/
export const emptyPenaltyForm = (): PenaltyFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  memberName: '',
  transactionDate: new Date().toISOString().slice(0, 10),
  paymentSeries: 'PNLT',
  paymentNo: '',
  noticeType: '',
  noticeDate: '',
  bankCharge: '0',
  prlAmount: '0',
  othersAmount: '0',
  ucplAmount: '0',
  mrclAmount: '0',
  totalAmount: '0',
  previousCharges: '0',
  memberAddress: '',
  enrollmentDate: '',
});

/*
 * This function is used to define the sumChargeFields type.
*/
export const sumChargeFields = (values: Pick<
  PenaltyFormValues,
  'bankCharge' | 'prlAmount' | 'othersAmount' | 'ucplAmount' | 'mrclAmount'
>) =>
  ['bankCharge', 'prlAmount', 'othersAmount', 'ucplAmount', 'mrclAmount'].reduce(
    (sum, key) => sum + Number(values[key as keyof typeof values] || 0),
    0
  );

/*
 * This function is used to define the recordToPenaltyForm type.
*/
export const recordToPenaltyForm = (record: PenaltyRecord): PenaltyFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  memberName: record.memberName ?? '',
  transactionDate: record.transactionDate ? String(record.transactionDate).slice(0, 10) : '',
  paymentSeries: record.paymentSeries || 'PNLT',
  paymentNo: String(record.paymentNo ?? ''),
  noticeType: record.noticeType ?? '',
  noticeDate: record.noticeDate ? String(record.noticeDate).slice(0, 10) : '',
  bankCharge: String(record.bankCharge ?? 0),
  prlAmount: String(record.prlAmount ?? 0),
  othersAmount: String(record.othersAmount ?? 0),
  ucplAmount: String(record.ucplAmount ?? 0),
  mrclAmount: String(record.mrclAmount ?? 0),
  totalAmount: String(record.totalAmount ?? 0),
  previousCharges: String(record.previousCharges ?? 0),
  memberAddress: record.memberAddress ?? '',
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
});

/*
 * This function is used to define the buildPenaltyPayload type.
*/
export const buildPenaltyPayload = (values: PenaltyFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  memberName: values.memberName.trim() || null,
  transactionDate: values.transactionDate || null,
  paymentSeries: values.paymentSeries.trim() || 'PNLT',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  noticeType: values.noticeType.trim() || null,
  noticeDate: values.noticeDate || null,
  bankCharge: Number(values.bankCharge || 0),
  prlAmount: Number(values.prlAmount || 0),
  othersAmount: Number(values.othersAmount || 0),
  ucplAmount: Number(values.ucplAmount || 0),
  mrclAmount: Number(values.mrclAmount || 0),
  totalAmount: Number(values.totalAmount || sumChargeFields(values)),
  previousCharges: Number(values.previousCharges || 0),
  memberAddress: values.memberAddress.trim() || null,
  enrollmentDate: values.enrollmentDate || null,
});

export const penaltyApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/penalties', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: PenaltyRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/penalties/${id}`).then((r) => unwrapApiData<PenaltyRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/penalties/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  nextNumber: (branchId: number, series = 'PNLT') =>
    api
      .get('/penalties/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api.post('/penalties', payload).then((r) => unwrapApiData<{ penaltyId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/penalties/${id}`, payload).then((r) => unwrapApiData<{ penaltyId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/penalties/${id}`).then((r) => unwrapApiData<{ penaltyId: number }>(r.data)),
};