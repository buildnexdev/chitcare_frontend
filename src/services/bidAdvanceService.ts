/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid advance service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the BidAdvanceType type.
*/
export type BidAdvanceType = 'Loan' | 'BidAdvance';

/*
 * This function is used to define the BidAdvanceRecord type.
*/
export type BidAdvanceRecord = {
  advanceId: number;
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
  advanceType: BidAdvanceType;
  interest: number;
  chequeNumber: string | null;
  chequeDate: string | null;
  adjTo: string | null;
  chitAmount: number;
  companyCommission: number;
  advanceAmount: number;
  lessAdjAmount: number;
  totalPaid: number;
  currentInstallment: string | null;
  defaultsCount: number;
  paidUpTo: string | null;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the BidAdvanceFormValues type.
*/
export type BidAdvanceFormValues = {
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
  advanceType: BidAdvanceType;
  interest: string;
  chequeNumber: string;
  chequeDate: string;
  adjTo: string;
  chitAmount: string;
  companyCommission: string;
  advanceAmount: string;
  lessAdjAmount: string;
  totalPaid: string;
  currentInstallment: string;
  defaultsCount: string;
  paidUpTo: string;
  memberAddress: string;
};

/*
 * This function is used to define the emptyBidAdvanceForm type.
*/
export const emptyBidAdvanceForm = (): BidAdvanceFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  paidTo: '',
  paymentSeries: 'BPA',
  paymentNo: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  narration: '',
  amount: '',
  advanceType: 'BidAdvance',
  interest: '0',
  chequeNumber: '',
  chequeDate: '',
  adjTo: '',
  chitAmount: '0',
  companyCommission: '0',
  advanceAmount: '0',
  lessAdjAmount: '0',
  totalPaid: '0',
  currentInstallment: '',
  defaultsCount: '0',
  paidUpTo: '',
  memberAddress: '',
});

/*
 * This function is used to define the recordToBidAdvanceForm type.
*/
export const recordToBidAdvanceForm = (record: BidAdvanceRecord): BidAdvanceFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  paidTo: record.paidTo ?? '',
  paymentSeries: record.paymentSeries || 'BPA',
  paymentNo: String(record.paymentNo ?? ''),
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  narration: record.narration ?? '',
  amount: String(record.amount ?? ''),
  advanceType: record.advanceType === 'Loan' ? 'Loan' : 'BidAdvance',
  interest: String(record.interest ?? 0),
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  adjTo: record.adjTo ?? '',
  chitAmount: String(record.chitAmount ?? 0),
  companyCommission: String(record.companyCommission ?? 0),
  advanceAmount: String(record.advanceAmount ?? 0),
  lessAdjAmount: String(record.lessAdjAmount ?? 0),
  totalPaid: String(record.totalPaid ?? 0),
  currentInstallment: record.currentInstallment ?? '',
  defaultsCount: String(record.defaultsCount ?? 0),
  paidUpTo: record.paidUpTo ?? '',
  memberAddress: record.memberAddress ?? '',
});

/*
 * This function is used to define the buildBidAdvancePayload type.
*/
export const buildBidAdvancePayload = (values: BidAdvanceFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  paidTo: values.paidTo.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'BPA',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  narration: values.narration.trim() || null,
  amount: Number(values.amount || 0),
  advanceType: values.advanceType,
  interest: Number(values.interest || 0),
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  adjTo: values.adjTo.trim() || null,
  chitAmount: Number(values.chitAmount || 0),
  companyCommission: Number(values.companyCommission || 0),
  advanceAmount: Number(values.advanceAmount || 0),
  lessAdjAmount: Number(values.lessAdjAmount || 0),
  totalPaid: Number(values.totalPaid || 0),
  currentInstallment: values.currentInstallment.trim() || null,
  defaultsCount: Number(values.defaultsCount || 0),
  paidUpTo: values.paidUpTo.trim() || null,
});

export const bidAdvanceApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/bid-advances', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: BidAdvanceRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/bid-advances/${id}`).then((r) => unwrapApiData<BidAdvanceRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/bid-advances/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  nextNumber: (branchId: number, series = 'BPA') =>
    api
      .get('/bid-advances/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api.post('/bid-advances', payload).then((r) => unwrapApiData<{ advanceId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/bid-advances/${id}`, payload).then((r) => unwrapApiData<{ advanceId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/bid-advances/${id}`).then((r) => unwrapApiData<{ advanceId: number }>(r.data)),
};