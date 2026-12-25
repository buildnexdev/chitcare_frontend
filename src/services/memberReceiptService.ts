/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member receipt service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ReceiptType type.
*/
export type ReceiptType = 'Member' | 'Daily' | 'DailyAdj' | 'SelfChit' | 'Weekly' | 'Advance';

export const DAILY_ADJ_MODES = ['Daily Adjustment', 'Cash', 'DD/Cheque'] as const;
export const SELF_CHIT_MODES = ['Cash', 'DD/Cheque', 'RTGS/NEFT'] as const;
export const WEEKLY_MODES = ['Cash', 'DD/Cheque'] as const;
export const ADVANCE_MODES = ['Cash', 'DD/Cheque', 'RTGS/NEFT'] as const;

/*
 * This function is used to define the InstallmentPreviewRow type.
*/
export type InstallmentPreviewRow = {
  instNo: number;
  auctionDate: string | null;
  monthLabel: string;
  dividend: number;
  amount: number;
  paid: number;
  due: number;
};

/*
 * This function is used to define the GroupMemberOption type.
*/
export type GroupMemberOption = {
  groupMemberId: number;
  memberId: number;
  memberCode: string | null;
  chitNumber: string | null;
  ticketNumber: string | null;
  subscriberName: string;
  enrollmentDate: string | null;
  subscriptionAmount: number;
  memberStatus: string;
};

/*
 * This function is used to define the SelfChitTicketLine type.
*/
export type SelfChitTicketLine = {
  lineId?: number;
  receiptId?: number;
  groupId: number | null;
  groupMemberId: number | null;
  memberId?: number | null;
  groupName: string | null;
  chitNo: string | null;
  outstanding: number;
  adjAmount: number;
  bankCharges: number;
  penalty: number;
  adjMonths: string | null;
  subscriptionAmount?: number;
};

/*
 * This function is used to define the ReceiptPreview type.
*/
export type ReceiptPreview = {
  groupMemberId: number;
  groupId: number;
  memberId: number;
  branchId: number;
  chitNumber: string | null;
  ticketNumber: string | null;
  subscriberName: string;
  subscriberCode: string | null;
  memberAddress: string | null;
  chitGroupCode: string | null;
  chitGroupName: string | null;
  monthlySubscription: number;
  chitDurationMonths: number;
  payable: number;
  paid: number;
  paidUpTo: string | null;
  lessAtCr: number;
  netDue: number;
  penalty: number;
  balance: number;
  installmentHistory: InstallmentPreviewRow[];
};

/*
 * This function is used to define the MemberReceiptRecord type.
*/
export type MemberReceiptRecord = {
  receiptId: number;
  receiptNumber: string;
  receiptDate: string | null;
  receiptType: ReceiptType | string;
  subscriberName: string;
  subscriberCode: string | null;
  chitGroupName: string | null;
  ticketNumber: string | null;
  paymentMode: string | null;
  mode: string | null;
  transactionReference: string | null;
  receiptAmount: number;
  branchId: number | null;
  branchName: string | null;
  collectionAtBranchId: number | null;
  collectionAtBranchName: string | null;
  collectionAgentId: number | null;
  collectionAgentName: string | null;
  debitAccountId: number | null;
  debitToLabel: string | null;
  receiptSeries: string | null;
  receiptNo: string | null;
  trNo: string | null;
  trDate: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupMemberId: number | null;
  charges: number;
  discount: number;
  futureAmount: number;
  incentive: number;
  totalCharges: number;
  subscriptionAmount: number;
  reason: string | null;
  adjustedFrom: string | null;
  adjustedTo: string | null;
  installmentFrom: number | null;
  installmentTo: number | null;
  bankCharges: number;
  penalty: number;
  incCharge: number;
  verifCharge: number;
  enrollmentFee: number;
  otherCharges: number;
  chequeNumber: string | null;
  chequeDate: string | null;
  chequeBank: string | null;
  chequePlace: string | null;
  chequeAmount: number | null;
  chequeNonLocal: boolean;
  sameCheque: boolean;
  lessAtCr: number;
  netDue: number;
  status: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
  selfChitLines?: SelfChitTicketLine[];
};

/*
 * This function is used to define the MemberReceiptFormValues type.
*/
export type MemberReceiptFormValues = {
  receiptType: ReceiptType;
  branchId: string;
  collectionAtBranchId: string;
  mode: string;
  receiptDate: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  subscriberName: string;
  subscriberCode: string;
  chitGroupName: string;
  receiptSeries: string;
  receiptNo: string;
  trNo: string;
  trDate: string;
  collectionAgentId: string;
  debitToLabel: string;
  debitAccountId: string;
  receiptAmount: string;
  incentive: string;
  totalCharges: string;
  futureAmount: string;
  subscriptionAmount: string;
  discount: string;
  bankCharges: string;
  penalty: string;
  incCharge: string;
  verifCharge: string;
  enrollmentFee: string;
  otherCharges: string;
  installmentFrom: string;
  installmentTo: string;
  reason: string;
  adjustedFrom: string;
  adjustedTo: string;
  chequeNumber: string;
  chequeDate: string;
  chequeBank: string;
  chequePlace: string;
  chequeAmount: string;
  chequeNonLocal: boolean;
  sameCheque: boolean;
  lessAtCr: string;
  netDue: string;
};

export const MEMBER_MODES = [
  'Cash',
  'DD/Cheque',
  'B.P Adjustment',
  'Bid Advance',
  'Transfer',
  'Agent Commission',
  'Cancelled Adjustment',
  'General Adjustments',
  'Daily Adjustment',
  'Weekly Receipt',
  'RTGS/NEFT',
  'Adv. Rct. Adj',
] as const;

export const DAILY_MODES = ['Cash', 'DD/Cheque'] as const;

export const ADJUSTED_FROM_MODES = new Set([
  'B.P Adjustment',
  'Bid Advance',
  'Transfer',
  'Agent Commission',
  'Cancelled Adjustment',
  'General Adjustments',
  'Adv. Rct. Adj',
  'Adv.Rct.Adj',
]);

export const ADJUSTED_TO_MODES = new Set(['Daily Adjustment', 'Weekly Receipt']);

export const CHEQUE_MODES = new Set(['DD/Cheque', 'RTGS/NEFT']);

/*
 * This function is used to define the normalizeAdvRctAdjMode type.
*/
export const normalizeAdvRctAdjMode = (value: string | null | undefined) => {
  const raw = String(value ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (raw === 'adv.rct.adj' || raw === 'advrctadj') return 'Adv. Rct. Adj';
  return value ?? '';
};

/*
 * This function is used to define the normalizeType type.
*/
const normalizeType = (value: string | undefined | null): ReceiptType => {
  const raw = String(value ?? 'Member').trim().toLowerCase();
  if (raw === 'dailyadj' || raw === 'daily_adj' || raw === 'daily-adj' || raw === 'daily adj') {
    return 'DailyAdj';
  }
  if (raw === 'selfchit' || raw === 'self_chit' || raw === 'self-chit' || raw === 'self chit') {
    return 'SelfChit';
  }
  if (raw === 'weekly') return 'Weekly';
  if (raw === 'advance' || raw === 'adv') return 'Advance';
  if (raw === 'daily') return 'Daily';
  return 'Member';
};

/*
 * This function is used to define the emptyMemberReceiptForm type.
*/
export const emptyMemberReceiptForm = (
  receiptType: ReceiptType = 'Member'
): MemberReceiptFormValues => ({
  receiptType,
  branchId: '',
  collectionAtBranchId: '',
  mode: receiptType === 'DailyAdj' ? 'Daily Adjustment' : 'Cash',
  receiptDate: new Date().toISOString().slice(0, 10),
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  subscriberName: '',
  subscriberCode: '',
  chitGroupName: '',
  receiptSeries: '',
  receiptNo: '',
  trNo: '',
  trDate: '',
  collectionAgentId: '',
  debitToLabel: receiptType === 'DailyAdj' ? '' : 'CASH ON HAND',
  debitAccountId: '',
  receiptAmount: '',
  incentive: '0',
  totalCharges: '0',
  futureAmount: '0',
  subscriptionAmount: '0',
  discount: '0',
  bankCharges: '0',
  penalty: '0',
  incCharge: '0',
  verifCharge: '0',
  enrollmentFee: '0',
  otherCharges: '0',
  installmentFrom: '',
  installmentTo: '',
  reason: '',
  adjustedFrom: '',
  adjustedTo: '',
  chequeNumber: '',
  chequeDate: '',
  chequeBank: '',
  chequePlace: '',
  chequeAmount: '',
  chequeNonLocal: false,
  sameCheque: false,
  lessAtCr: '0',
  netDue: '0',
});

/*
 * This function is used to define the recordToForm type.
*/
export const recordToForm = (record: MemberReceiptRecord): MemberReceiptFormValues => ({
  receiptType: normalizeType(record.receiptType),
  branchId: record.branchId ? String(record.branchId) : '',
  collectionAtBranchId: record.collectionAtBranchId
    ? String(record.collectionAtBranchId)
    : record.branchId
      ? String(record.branchId)
      : '',
  mode: record.mode || record.paymentMode || 'Cash',
  receiptDate: record.receiptDate ? String(record.receiptDate).slice(0, 10) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  subscriberName: record.subscriberName ?? '',
  subscriberCode: record.subscriberCode ?? '',
  chitGroupName: record.chitGroupName ?? '',
  receiptSeries: record.receiptSeries ?? '',
  receiptNo: record.receiptNo ?? '',
  trNo: record.trNo ?? '',
  trDate: record.trDate ? String(record.trDate).slice(0, 10) : '',
  collectionAgentId: record.collectionAgentId ? String(record.collectionAgentId) : '',
  debitToLabel:
    record.debitToLabel ??
    ((record.mode || record.paymentMode || 'Cash') === 'Cash' ? 'CASH ON HAND' : ''),
  debitAccountId: record.debitAccountId ? String(record.debitAccountId) : '',
  receiptAmount: String(record.receiptAmount ?? 0),
  incentive: String(record.incentive ?? 0),
  totalCharges: String(record.totalCharges ?? 0),
  futureAmount: String(record.futureAmount ?? 0),
  subscriptionAmount: String(record.subscriptionAmount ?? 0),
  discount: String(record.discount ?? 0),
  bankCharges: String(record.bankCharges ?? 0),
  penalty: String(record.penalty ?? 0),
  incCharge: String(record.incCharge ?? 0),
  verifCharge: String(record.verifCharge ?? 0),
  enrollmentFee: String(record.enrollmentFee ?? 0),
  otherCharges: String(record.otherCharges ?? 0),
  installmentFrom:
    record.installmentFrom !== null && record.installmentFrom !== undefined
      ? String(record.installmentFrom)
      : '',
  installmentTo:
    record.installmentTo !== null && record.installmentTo !== undefined
      ? String(record.installmentTo)
      : '',
  reason: record.reason ?? '',
  adjustedFrom: record.adjustedFrom ?? '',
  adjustedTo: record.adjustedTo ?? '',
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  chequeBank: record.chequeBank ?? '',
  chequePlace: record.chequePlace ?? '',
  chequeAmount:
    record.chequeAmount !== null && record.chequeAmount !== undefined
      ? String(record.chequeAmount)
      : '',
  chequeNonLocal: Boolean(record.chequeNonLocal),
  sameCheque: Boolean(record.sameCheque),
  lessAtCr: String(record.lessAtCr ?? 0),
  netDue: String(record.netDue ?? 0),
});

/*
 * This function is used to define the buildReceiptPayload type.
*/
export const buildReceiptPayload = (
  values: MemberReceiptFormValues,
  extras: { selfChitLines?: SelfChitTicketLine[] } = {}
) => ({
  receiptType: values.receiptType,
  branchId: values.branchId ? Number(values.branchId) : null,
  collectionAtBranchId: values.collectionAtBranchId
    ? Number(values.collectionAtBranchId)
    : values.branchId
      ? Number(values.branchId)
      : null,
  mode: values.mode,
  paymentMode: values.mode,
  receiptDate: values.receiptDate || null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  subscriberName: values.subscriberName.trim() || null,
  subscriberCode: values.subscriberCode.trim() || null,
  chitGroupName: values.chitGroupName.trim() || null,
  receiptSeries: values.receiptSeries.trim() || null,
  receiptNo: values.receiptNo.trim() || null,
  trNo: values.trNo.trim() || null,
  trDate: values.trDate || null,
  collectionAgentId: values.collectionAgentId ? Number(values.collectionAgentId) : null,
  debitToLabel: values.debitToLabel.trim() || null,
  debitAccountId: values.debitAccountId ? Number(values.debitAccountId) : null,
  receiptAmount: Number(values.receiptAmount || 0),
  incentive: Number(values.incentive || 0),
  totalCharges: Number(values.totalCharges || 0),
  futureAmount: Number(values.futureAmount || 0),
  subscriptionAmount: Number(values.subscriptionAmount || 0),
  discount: Number(values.discount || 0),
  bankCharges: Number(values.bankCharges || 0),
  penalty: Number(values.penalty || 0),
  incCharge: Number(values.incCharge || 0),
  verifCharge: Number(values.verifCharge || 0),
  enrollmentFee: Number(values.enrollmentFee || 0),
  otherCharges: Number(values.otherCharges || 0),
  installmentFrom: values.installmentFrom ? Number(values.installmentFrom) : null,
  installmentTo: values.installmentTo ? Number(values.installmentTo) : null,
  reason: values.reason.trim() || null,
  adjustedFrom: values.adjustedFrom.trim() || null,
  adjustedTo: values.adjustedTo.trim() || null,
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  chequeBank: values.chequeBank.trim() || null,
  chequePlace: values.chequePlace.trim() || null,
  chequeAmount: values.chequeAmount === '' ? null : Number(values.chequeAmount || 0),
  chequeNonLocal: values.chequeNonLocal,
  sameCheque: values.sameCheque,
  lessAtCr: Number(values.lessAtCr || 0),
  netDue: Number(values.netDue || 0),
  ...(extras.selfChitLines
    ? {
        selfChitLines: extras.selfChitLines.map((line) => ({
          groupId: line.groupId,
          groupMemberId: line.groupMemberId,
          groupName: line.groupName,
          chitNo: line.chitNo,
          outstanding: Number(line.outstanding || 0),
          adjAmount: Number(line.adjAmount || 0),
          bankCharges: Number(line.bankCharges || 0),
          penalty: Number(line.penalty || 0),
          adjMonths: line.adjMonths || null,
        })),
      }
    : {}),
});

export const memberReceiptApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/member-receipts', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: MemberReceiptRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (receiptId: number) =>
    api
      .get(`/member-receipts/${receiptId}`)
      .then((response) => unwrapApiData<MemberReceiptRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/member-receipts', payload)
      .then(
        (response) =>
          unwrapApiData<{ receiptId: number; receiptNumber: string }>(response.data)
      ),

  update: (receiptId: number, payload: Record<string, unknown>) =>
    api
      .put(`/member-receipts/${receiptId}`, payload)
      .then((response) => unwrapApiData<{ receiptId: number }>(response.data)),

  cancel: (receiptId: number) =>
    api
      .patch(`/member-receipts/${receiptId}/cancel`)
      .then((response) => unwrapApiData<{ receiptId: number; status: string }>(response.data)),

  remove: (receiptId: number) =>
    api
      .delete(`/member-receipts/${receiptId}`)
      .then((response) => unwrapApiData<{ receiptId: number; status: string }>(response.data)),

  preview: (groupMemberId: number) =>
    api
      .get('/member-receipts/preview', { params: { groupMemberId } })
      .then((response) => unwrapApiData<ReceiptPreview>(response.data)),

  groupMembers: (groupId: number) =>
    api
      .get('/member-receipts/lookups/group-members', { params: { groupId } })
      .then((response) => unwrapApiData<{ data: GroupMemberOption[] }>(response.data)),

  selfChitTickets: (params: { groupMemberId?: number; memberId?: number }) =>
    api
      .get('/member-receipts/lookups/self-chit-tickets', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SelfChitTicketLine[];
            memberId: number;
            selfChitCount: number;
          }>(response.data)
      ),

  modes: (type: ReceiptType = 'Member') =>
    api
      .get('/member-receipts/lookups/modes', { params: { type } })
      .then(
        (response) =>
          unwrapApiData<{
            type: ReceiptType;
            modes: string[];
            adjustedFromModes: string[];
            adjustedToModes: string[];
            chequeModes: string[];
          }>(response.data)
      ),
};
