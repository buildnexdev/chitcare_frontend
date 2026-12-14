/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction entry service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AuctionEntryRecord type.
*/
export type AuctionEntryRecord = {
  auctionEntryId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  bidderName: string;
  auctionNo: number;
  installmentNo: number | null;
  auctionDate: string | null;
  chitValue: number;
  dueDate: string | null;
  bidLoss: number;
  nextAuctionDate: string | null;
  bidPayable: number;
  bidAmount: number;
  companyCommission: number;
  listOrder: number | null;
  dividendPayable: number;
  participantType: string | null;
  subscriptionAmount: number;
  minutesFilingDate: string | null;
  dividend: number;
  netPayable: number;
  prizedSubscriberName: string | null;
  prizedSubscriberAddress: string | null;
  status: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the AuctionEntryPreview type.
*/
export type AuctionEntryPreview = {
  branchId: number;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  chitValue: number;
  subscriptionAmount: number;
  installmentNo: number;
  auctionNo: number;
  memberCount: number;
  installments: number;
  commissionPercentage: number;
  foremanCommission: number;
  groupMemberId?: number;
  ticketNumber?: string;
  bidderName?: string;
  prizedSubscriberName?: string;
  prizedSubscriberAddress?: string | null;
  bidLoss: number;
  bidPayable: number;
  companyCommission: number;
  dividendPayable: number;
  dividend: number;
  netPayable: number;
};

/*
 * This function is used to define the AuctionEntryFormValues type.
*/
export type AuctionEntryFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  bidderName: string;
  auctionNo: string;
  installmentNo: string;
  auctionDate: string;
  chitValue: string;
  dueDate: string;
  bidLoss: string;
  nextAuctionDate: string;
  bidPayable: string;
  bidAmount: string;
  companyCommission: string;
  listOrder: string;
  dividendPayable: string;
  participantType: string;
  subscriptionAmount: string;
  minutesFilingDate: string;
  dividend: string;
  netPayable: string;
  prizedSubscriberName: string;
  prizedSubscriberAddress: string;
  memberCount: string;
  installments: string;
  commissionPercentage: string;
  foremanCommission: string;
};

/*
 * This function is used to define the calcAuctionDerived type.
*/
export const calcAuctionDerived = (input: {
  chitValue: number;
  bidAmount: number;
  subscription: number;
  commissionPercentage: number;
  foremanCommission: number;
  memberCount: number;
  installments: number;
}) => {
  const bidLoss = input.bidAmount;
  const bidPayable = input.chitValue - input.bidAmount;
  let companyCommission = 0;
  if (input.commissionPercentage > 0 && input.chitValue > 0) {
    companyCommission = (input.chitValue * input.commissionPercentage) / 100;
  } else if (input.foremanCommission > 0) {
    companyCommission = input.foremanCommission;
  }
  const dividendPayable = bidLoss - companyCommission;
  const divisor =
    input.memberCount > 1 ? input.memberCount - 1 : input.installments > 0 ? input.installments : 1;
  const dividend = divisor > 0 ? dividendPayable / divisor : 0;
  const netPayable = input.subscription - dividend;
  return { bidLoss, bidPayable, companyCommission, dividendPayable, dividend, netPayable };
};

/*
 * This function is used to define the applyAuctionCalcToForm type.
*/
export const applyAuctionCalcToForm = (
  values: AuctionEntryFormValues,
  bidAmountOverride?: string
): Pick<
  AuctionEntryFormValues,
  'bidLoss' | 'bidPayable' | 'companyCommission' | 'dividendPayable' | 'dividend' | 'netPayable'
> => {
  const bidAmount = Number(bidAmountOverride ?? values.bidAmount ?? 0);
  const derived = calcAuctionDerived({
    chitValue: Number(values.chitValue || 0),
    bidAmount,
    subscription: Number(values.subscriptionAmount || 0),
    commissionPercentage: Number(values.commissionPercentage || 0),
    foremanCommission: Number(values.foremanCommission || 0),
    memberCount: Number(values.memberCount || 0),
    installments: Number(values.installments || 0),
  });
  return {
    bidLoss: String(derived.bidLoss),
    bidPayable: String(derived.bidPayable),
    companyCommission: String(derived.companyCommission),
    dividendPayable: String(derived.dividendPayable),
    dividend: String(derived.dividend),
    netPayable: String(derived.netPayable),
  };
};

/*
 * This function is used to define the emptyAuctionEntryForm type.
*/
export const emptyAuctionEntryForm = (): AuctionEntryFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  bidderName: '',
  auctionNo: '',
  installmentNo: '',
  auctionDate: new Date().toISOString().slice(0, 10),
  chitValue: '0',
  dueDate: '',
  bidLoss: '0',
  nextAuctionDate: '',
  bidPayable: '0',
  bidAmount: '0',
  companyCommission: '0',
  listOrder: '',
  dividendPayable: '0',
  participantType: 'Prized Bidder',
  subscriptionAmount: '0',
  minutesFilingDate: '',
  dividend: '0',
  netPayable: '0',
  prizedSubscriberName: '',
  prizedSubscriberAddress: '',
  memberCount: '0',
  installments: '0',
  commissionPercentage: '0',
  foremanCommission: '0',
});

/*
 * This function is used to define the recordToAuctionForm type.
*/
export const recordToAuctionForm = (record: AuctionEntryRecord): AuctionEntryFormValues => ({
  branchId: record.branchId ? String(record.branchId) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  bidderName: record.bidderName ?? '',
  auctionNo: String(record.auctionNo ?? ''),
  installmentNo: record.installmentNo != null ? String(record.installmentNo) : '',
  auctionDate: record.auctionDate ? String(record.auctionDate).slice(0, 10) : '',
  chitValue: String(record.chitValue ?? 0),
  dueDate: record.dueDate ? String(record.dueDate).slice(0, 10) : '',
  bidLoss: String(record.bidLoss ?? 0),
  nextAuctionDate: record.nextAuctionDate ? String(record.nextAuctionDate).slice(0, 10) : '',
  bidPayable: String(record.bidPayable ?? 0),
  bidAmount: String(record.bidAmount ?? 0),
  companyCommission: String(record.companyCommission ?? 0),
  listOrder: record.listOrder != null ? String(record.listOrder) : '',
  dividendPayable: String(record.dividendPayable ?? 0),
  participantType: record.participantType ?? 'Prized Bidder',
  subscriptionAmount: String(record.subscriptionAmount ?? 0),
  minutesFilingDate: record.minutesFilingDate
    ? String(record.minutesFilingDate).slice(0, 10)
    : '',
  dividend: String(record.dividend ?? 0),
  netPayable: String(record.netPayable ?? 0),
  prizedSubscriberName: record.prizedSubscriberName ?? '',
  prizedSubscriberAddress: record.prizedSubscriberAddress ?? '',
  memberCount: '0',
  installments: '0',
  commissionPercentage: '0',
  foremanCommission: '0',
});

/*
 * This function is used to define the buildAuctionPayload type.
*/
export const buildAuctionPayload = (values: AuctionEntryFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  bidderName: values.bidderName.trim() || null,
  auctionNo: Number(values.auctionNo || 0),
  installmentNo: values.installmentNo ? Number(values.installmentNo) : null,
  auctionDate: values.auctionDate || null,
  chitValue: Number(values.chitValue || 0),
  dueDate: values.dueDate || null,
  bidLoss: Number(values.bidLoss || 0),
  nextAuctionDate: values.nextAuctionDate || null,
  bidPayable: Number(values.bidPayable || 0),
  bidAmount: Number(values.bidAmount || 0),
  companyCommission: Number(values.companyCommission || 0),
  listOrder: values.listOrder ? Number(values.listOrder) : null,
  dividendPayable: Number(values.dividendPayable || 0),
  participantType: values.participantType || null,
  subscriptionAmount: Number(values.subscriptionAmount || 0),
  minutesFilingDate: values.minutesFilingDate || null,
  dividend: Number(values.dividend || 0),
  netPayable: Number(values.netPayable || 0),
  prizedSubscriberName: values.prizedSubscriberName.trim() || null,
  prizedSubscriberAddress: values.prizedSubscriberAddress.trim() || null,
});

export const auctionEntryApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/auction-entries', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: AuctionEntryRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (auctionEntryId: number) =>
    api
      .get(`/auction-entries/${auctionEntryId}`)
      .then((response) => unwrapApiData<AuctionEntryRecord>(response.data)),

  preview: (branchId: number, groupId: number, ticketNumber?: string) =>
    api
      .get('/auction-entries/preview', {
        params: { branchId, groupId, ticketNumber: ticketNumber || undefined },
      })
      .then((response) => unwrapApiData<AuctionEntryPreview>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/auction-entries', payload)
      .then((response) => unwrapApiData<{ auctionEntryId: number }>(response.data)),

  update: (auctionEntryId: number, payload: Record<string, unknown>) =>
    api
      .put(`/auction-entries/${auctionEntryId}`, payload)
      .then((response) => unwrapApiData<{ auctionEntryId: number }>(response.data)),

  cancel: (auctionEntryId: number) =>
    api
      .patch(`/auction-entries/${auctionEntryId}/cancel`)
      .then((response) => unwrapApiData<{ auctionEntryId: number; status: string }>(response.data)),
};