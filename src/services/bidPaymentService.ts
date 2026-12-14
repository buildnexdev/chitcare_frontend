/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid payment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the BidPaymentRecord type.
*/
export type BidPaymentRecord = {
  paymentId: number;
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
  auctionEntryId: number | null;
  adjTo: string | null;
  chitAmount: number;
  companyCommission: number;
  bidAmount: number;
  bidPayable: number;
  bpAdj: number;
  bidAdvAdj: number;
  paidAmt: number;
  netPayable: number;
  currentInstallment: string | null;
  defaultsCount: number;
  paidUpTo: string | null;
  auctionOn: string | null;
  instMonthYear: string | null;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the BidPaymentFormValues type.
*/
export type BidPaymentFormValues = {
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
  memberAddress: string;
  currentInstallment: string;
  defaultsCount: string;
  paidUpTo: string;
  auctionOn: string;
  instMonthYear: string;
  chitAmount: string;
  companyCommission: string;
  bidAmount: string;
  bidPayable: string;
  bpAdj: string;
  bidAdvAdj: string;
  paidAmt: string;
  netPayable: string;
};

/*
 * This function is used to define the emptyBidPaymentForm type.
*/
export const emptyBidPaymentForm = (): BidPaymentFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  paidTo: '',
  paymentSeries: 'BPY',
  paymentNo: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  narration: '',
  amount: '',
  chequeNumber: '',
  chequeDate: '',
  adjTo: '',
  memberAddress: '',
  currentInstallment: '',
  defaultsCount: '0',
  paidUpTo: '',
  auctionOn: '',
  instMonthYear: '',
  chitAmount: '0',
  companyCommission: '0',
  bidAmount: '0',
  bidPayable: '0',
  bpAdj: '0',
  bidAdvAdj: '0',
  paidAmt: '0',
  netPayable: '0',
});

/*
 * This function is used to define the recordToBidPaymentForm type.
*/
export const recordToBidPaymentForm = (record: BidPaymentRecord): BidPaymentFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  paidTo: record.paidTo ?? '',
  paymentSeries: record.paymentSeries || 'BPY',
  paymentNo: String(record.paymentNo ?? ''),
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  narration: record.narration ?? '',
  amount: String(record.amount ?? ''),
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  adjTo: record.adjTo ?? '',
  memberAddress: record.memberAddress ?? '',
  currentInstallment: record.currentInstallment ?? '',
  defaultsCount: String(record.defaultsCount ?? 0),
  paidUpTo: record.paidUpTo ?? '',
  auctionOn: record.auctionOn ? String(record.auctionOn).slice(0, 10) : '',
  instMonthYear: record.instMonthYear ?? '',
  chitAmount: String(record.chitAmount ?? 0),
  companyCommission: String(record.companyCommission ?? 0),
  bidAmount: String(record.bidAmount ?? 0),
  bidPayable: String(record.bidPayable ?? 0),
  bpAdj: String(record.bpAdj ?? 0),
  bidAdvAdj: String(record.bidAdvAdj ?? 0),
  paidAmt: String(record.paidAmt ?? 0),
  netPayable: String(record.netPayable ?? 0),
});

/*
 * This function is used to define the buildBidPaymentPayload type.
*/
export const buildBidPaymentPayload = (values: BidPaymentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  paidTo: values.paidTo.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'BPY',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  narration: values.narration.trim() || null,
  amount: Number(values.amount || 0),
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  adjTo: values.adjTo.trim() || null,
  chitAmount: Number(values.chitAmount || 0),
  companyCommission: Number(values.companyCommission || 0),
  bidAmount: Number(values.bidAmount || 0),
  bidPayable: Number(values.bidPayable || 0),
  bpAdj: Number(values.bpAdj || 0),
  bidAdvAdj: Number(values.bidAdvAdj || 0),
  paidAmt: Number(values.paidAmt || 0),
  netPayable: Number(values.netPayable || 0),
  currentInstallment: values.currentInstallment.trim() || null,
  defaultsCount: Number(values.defaultsCount || 0),
  paidUpTo: values.paidUpTo.trim() || null,
  auctionOn: values.auctionOn || null,
  instMonthYear: values.instMonthYear.trim() || null,
});

export const bidPaymentApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/bid-payments', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: BidPaymentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/bid-payments/${id}`).then((r) => unwrapApiData<BidPaymentRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/bid-payments/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  nextNumber: (branchId: number, series = 'BPY') =>
    api
      .get('/bid-payments/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api.post('/bid-payments', payload).then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/bid-payments/${id}`, payload).then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/bid-payments/${id}`).then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
};
