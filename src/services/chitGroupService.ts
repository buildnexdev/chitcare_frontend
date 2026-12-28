/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit group service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ChitGroupStatus type.
*/
export type ChitGroupStatus =
  | 'running'
  | 'Draft'
  | 'Pending Approval'
  | 'Active'
  | 'Completed'
  | 'Closed';

/*
 * This function is used to define the ChitGroupListRecord type.
*/
export type ChitGroupListRecord = {
  groupId: number;
  groupCode: string;
  groupName: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  chitType: string;
  groupCategory: string | null;
  numberOfMembers: number;
  enrolledMembers: number;
  groupStartDate: string;
  groupEndDate: string;
  groupStatus: ChitGroupStatus;
  isActive?: boolean;
  isPublish?: boolean;
  createdon?: string | null;
  createdby?: number | null;
  totalChitValue: number | null;
  monthlySubscriptionAmount: number | null;
  chitDurationMonths: number | null;
  hasTransactions: boolean;
  remarks?: string | null;
  showOnWebsite?: boolean;
};

/*
 * This function is used to define the ChitGroupDetail type.
*/
export type ChitGroupDetail = ChitGroupListRecord & {
  description: string | null;
  remarks: string | null;
  groupManagerId: number | null;
  assignedAgentId: number | null;
  supportingDocuments: string | null;
  financial: {
    totalChitValue: number;
    monthlySubscriptionAmount: number;
    chitDurationMonths: number;
    commissionPercentage: number;
    foremanCommission: number | null;
    gstPercentage: number | null;
    latePaymentPenalty: number | null;
    latePaymentPenaltyType: string | null;
    minimumBidPercentage: number | null;
    maximumBidPercentage: number | null;
  };
  auction: {
    auctionType: string | null;
    auctionFrequency: string | null;
    auctionDay: string | null;
    auctionTime: string | null;
    auctionLocation: string | null;
    minimumBid: number | null;
    maximumBid: number | null;
    bidIncrementAmount: number | null;
    dividendDistribution: string | null;
  };
  enrollment: {
    enrollmentStartDate: string | null;
    enrollmentEndDate: string | null;
    maximumMembers: number;
    allowNewEnrollment: boolean;
    requireGuarantor: boolean;
    requireKyc: boolean;
    allowMemberTransfer: boolean;
  };
  accounts: {
    collectionAccountId: number | null;
    liabilityAccountId: number | null;
    commissionIncomeAccountId: number | null;
    penaltyIncomeAccountId: number | null;
    dividendPayableAccountId: number | null;
    auctionPrizePayableAccountId: number | null;
  };
  statusHistory: Array<{
    historyId: number;
    fromStatus: string | null;
    toStatus: string;
    remarks: string | null;
    changedBy: number | null;
    changedAt: string;
  }>;
};

/*
 * This function is used to define the ChitGroupFormValues type.
*/
export type ChitGroupFormValues = {
  groupCode: string;
  groupName: string;
  branchId: string;
  chitType: string;
  groupCategory: string;
  numberOfMembers: string;
  groupStartDate: string;
  groupEndDate: string;
  groupStatus: ChitGroupStatus;
  description: string;
  totalChitValue: string;
  monthlySubscriptionAmount: string;
  chitDurationMonths: string;
  commissionPercentage: string;
  foremanCommission: string;
  gstPercentage: string;
  latePaymentPenalty: string;
  latePaymentPenaltyType: string;
  minimumBidPercentage: string;
  maximumBidPercentage: string;
  auctionType: string;
  auctionFrequency: string;
  auctionDay: string;
  auctionTime: string;
  auctionLocation: string;
  minimumBid: string;
  maximumBid: string;
  bidIncrementAmount: string;
  dividendDistribution: string;
  enrollmentStartDate: string;
  enrollmentEndDate: string;
  maximumMembers: string;
  allowNewEnrollment: boolean;
  requireGuarantor: boolean;
  requireKyc: boolean;
  allowMemberTransfer: boolean;
  collectionAccountId: string;
  liabilityAccountId: string;
  commissionIncomeAccountId: string;
  penaltyIncomeAccountId: string;
  dividendPayableAccountId: string;
  auctionPrizePayableAccountId: string;
  groupManagerId: string;
  assignedAgentId: string;
  remarks: string;
  supportingDocuments: string;
  // Legacy Chit Group Entry fields (persisted in remarks meta)
  regNumber: string;
  regDate: string;
  chitSeries: string;
  chitNo: string;
  psoNumber: string;
  psoDate: string;
  companyChitNo: string;
  noAuctionInstalment: string;
  maxCeilingPercent: string;
  penaltyNpsPercent: string;
  penaltyPsPercent: string;
  roundDividend: boolean;
  accountPostingAll: boolean;
  accountPostingAuction: boolean;
  accountPostingPayments: boolean;
  accountPostingReceipts: boolean;
  auctionsPerMonth: string;
  auctionWeekNo: string;
  auctionTimeTo: string;
  fdrNumber: string;
  fdrDate: string;
  fdrAmount: string;
  fdrMaturityAmount: string;
  fdrMaturityDate: string;
  fdrInterestPeriod: string;
  fdrRateOfInterest: string;
  fdrBankName: string;
  sendSms: boolean;
  showOnWebsite: boolean;
};

const META_START = '---CHIT_GROUP_META---';
const META_END = '---END_CHIT_GROUP_META---';

/*
 * This function is used to define the ChitGroupMeta type.
*/
type ChitGroupMeta = {
  regNumber?: string;
  regDate?: string;
  chitSeries?: string;
  chitNo?: string;
  psoNumber?: string;
  psoDate?: string;
  companyChitNo?: string;
  noAuctionInstalment?: string;
  maxCeilingPercent?: string;
  penaltyNpsPercent?: string;
  penaltyPsPercent?: string;
  roundDividend?: boolean;
  accountPostingAll?: boolean;
  accountPostingAuction?: boolean;
  accountPostingPayments?: boolean;
  accountPostingReceipts?: boolean;
  auctionsPerMonth?: string;
  auctionWeekNo?: string;
  auctionTimeTo?: string;
  fdrNumber?: string;
  fdrDate?: string;
  fdrAmount?: string;
  fdrMaturityAmount?: string;
  fdrMaturityDate?: string;
  fdrInterestPeriod?: string;
  fdrRateOfInterest?: string;
  fdrBankName?: string;
  sendSms?: boolean;
};

/*
 * This function is used to define the emptyMeta type.
*/
const emptyMeta = (): Required<ChitGroupMeta> => ({
  regNumber: '',
  regDate: '',
  chitSeries: '',
  chitNo: '',
  psoNumber: '',
  psoDate: '',
  companyChitNo: '1',
  noAuctionInstalment: '',
  maxCeilingPercent: '30',
  penaltyNpsPercent: '3',
  penaltyPsPercent: '6',
  roundDividend: true,
  accountPostingAll: true,
  accountPostingAuction: true,
  accountPostingPayments: true,
  accountPostingReceipts: true,
  auctionsPerMonth: '1',
  auctionWeekNo: '4',
  auctionTimeTo: '',
  fdrNumber: '',
  fdrDate: '',
  fdrAmount: '',
  fdrMaturityAmount: '',
  fdrMaturityDate: '',
  fdrInterestPeriod: 'Quarterly',
  fdrRateOfInterest: '',
  fdrBankName: '',
  sendSms: false,
  showOnWebsite: false,
});

/*
 * This function is used to define the parseRemarksMeta type.
*/
export const parseRemarksMeta = (
  remarks: string | null | undefined
): { notes: string; meta: Required<ChitGroupMeta> } => {
  const text = remarks ?? '';
  const start = text.indexOf(META_START);
  const end = text.indexOf(META_END);
  if (start === -1 || end === -1 || end <= start) {
    return { notes: text, meta: emptyMeta() };
  }
  const json = text.slice(start + META_START.length, end).trim();
  const notes = `${text.slice(0, start)}${text.slice(end + META_END.length)}`.trim();
  try {
    const parsed = JSON.parse(json) as ChitGroupMeta;
    return { notes, meta: { ...emptyMeta(), ...parsed } };
  } catch {
    return { notes: text, meta: emptyMeta() };
  }
};

/*
 * This function is used to define the encodeRemarksMeta type.
*/
export const encodeRemarksMeta = (notes: string, meta: ChitGroupMeta) => {
  const payload = `${META_START}\n${JSON.stringify(meta)}\n${META_END}`;
  const trimmed = notes.trim();
  return trimmed ? `${trimmed}\n${payload}` : payload;
};

/*
 * This function is used to define the emptyChitGroupForm type.
*/
export const emptyChitGroupForm = (): ChitGroupFormValues => ({
  groupCode: '',
  groupName: '',
  branchId: '',
  chitType: 'Monthly',
  groupCategory: 'Regular Chit',
  numberOfMembers: '',
  groupStartDate: '',
  groupEndDate: '',
  groupStatus: 'running',
  description: '',
  totalChitValue: '',
  monthlySubscriptionAmount: '',
  chitDurationMonths: '',
  commissionPercentage: '',
  foremanCommission: '',
  gstPercentage: '',
  latePaymentPenalty: '',
  latePaymentPenaltyType: 'Fixed',
  minimumBidPercentage: '',
  maximumBidPercentage: '',
  auctionType: 'Open',
  auctionFrequency: 'Monthly',
  auctionDay: 'Sunday',
  auctionTime: '',
  auctionLocation: '',
  minimumBid: '',
  maximumBid: '',
  bidIncrementAmount: '',
  dividendDistribution: 'Equal',
  enrollmentStartDate: '',
  enrollmentEndDate: '',
  maximumMembers: '',
  allowNewEnrollment: true,
  requireGuarantor: true,
  requireKyc: true,
  allowMemberTransfer: false,
  collectionAccountId: '',
  liabilityAccountId: '',
  commissionIncomeAccountId: '',
  penaltyIncomeAccountId: '',
  dividendPayableAccountId: '',
  auctionPrizePayableAccountId: '',
  groupManagerId: '',
  assignedAgentId: '',
  remarks: '',
  supportingDocuments: '',
  ...emptyMeta(),
});

/*
 * This function is used to define the detailToChitGroupForm type.
*/
export const detailToChitGroupForm = (detail: ChitGroupDetail): ChitGroupFormValues => {
  const { notes, meta } = parseRemarksMeta(detail.remarks);
  return {
    ...emptyChitGroupForm(),
    groupCode: detail.groupCode,
    groupName: detail.groupName,
    branchId: String(detail.branchId),
    chitType: detail.chitType || 'Monthly',
    groupCategory: detail.groupCategory || 'Regular Chit',
    numberOfMembers: String(detail.numberOfMembers),
    groupStartDate: detail.groupStartDate,
    groupEndDate: detail.groupEndDate,
    groupStatus: detail.groupStatus,
    description: detail.description ?? '',
    totalChitValue: String(detail.financial.totalChitValue ?? ''),
    monthlySubscriptionAmount: String(detail.financial.monthlySubscriptionAmount ?? ''),
    chitDurationMonths: String(detail.financial.chitDurationMonths ?? ''),
    commissionPercentage: String(detail.financial.commissionPercentage ?? ''),
    foremanCommission:
      detail.financial.foremanCommission === null ? '' : String(detail.financial.foremanCommission),
    gstPercentage:
      detail.financial.gstPercentage === null ? '' : String(detail.financial.gstPercentage),
    latePaymentPenalty:
      detail.financial.latePaymentPenalty === null
        ? ''
        : String(detail.financial.latePaymentPenalty),
    latePaymentPenaltyType: detail.financial.latePaymentPenaltyType || 'Fixed',
    minimumBidPercentage:
      detail.financial.minimumBidPercentage === null
        ? ''
        : String(detail.financial.minimumBidPercentage),
    maximumBidPercentage:
      detail.financial.maximumBidPercentage === null
        ? meta.maxCeilingPercent || ''
        : String(detail.financial.maximumBidPercentage),
    auctionType: detail.auction.auctionType ?? 'Open',
    auctionFrequency: detail.auction.auctionFrequency ?? 'Monthly',
    auctionDay: detail.auction.auctionDay ?? 'Sunday',
    auctionTime: detail.auction.auctionTime ?? '',
    auctionLocation: detail.auction.auctionLocation ?? '',
    minimumBid: detail.auction.minimumBid === null ? '' : String(detail.auction.minimumBid),
    maximumBid: detail.auction.maximumBid === null ? '' : String(detail.auction.maximumBid),
    bidIncrementAmount:
      detail.auction.bidIncrementAmount === null ? '' : String(detail.auction.bidIncrementAmount),
    dividendDistribution: detail.auction.dividendDistribution ?? 'equal',
    enrollmentStartDate: detail.enrollment.enrollmentStartDate ?? '',
    enrollmentEndDate: detail.enrollment.enrollmentEndDate ?? '',
    maximumMembers: String(detail.enrollment.maximumMembers ?? ''),
    allowNewEnrollment: detail.enrollment.allowNewEnrollment,
    requireGuarantor: detail.enrollment.requireGuarantor,
    requireKyc: detail.enrollment.requireKyc,
    allowMemberTransfer: detail.enrollment.allowMemberTransfer,
    collectionAccountId: detail.accounts.collectionAccountId
      ? String(detail.accounts.collectionAccountId)
      : '',
    liabilityAccountId: detail.accounts.liabilityAccountId
      ? String(detail.accounts.liabilityAccountId)
      : '',
    commissionIncomeAccountId: detail.accounts.commissionIncomeAccountId
      ? String(detail.accounts.commissionIncomeAccountId)
      : '',
    penaltyIncomeAccountId: detail.accounts.penaltyIncomeAccountId
      ? String(detail.accounts.penaltyIncomeAccountId)
      : '',
    dividendPayableAccountId: detail.accounts.dividendPayableAccountId
      ? String(detail.accounts.dividendPayableAccountId)
      : '',
    auctionPrizePayableAccountId: detail.accounts.auctionPrizePayableAccountId
      ? String(detail.accounts.auctionPrizePayableAccountId)
      : '',
    groupManagerId: detail.groupManagerId ? String(detail.groupManagerId) : '',
    assignedAgentId: detail.assignedAgentId ? String(detail.assignedAgentId) : '',
    remarks: notes,
    supportingDocuments: detail.supportingDocuments ?? '',
    ...meta,
    showOnWebsite: Boolean(detail.showOnWebsite),
  };
};

/*
 * This function is used to define the optionalNumber type.
*/
const optionalNumber = (value: string | null | undefined) => {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
};

/*
 * This function is used to define the toSqlTime type.
*/
const toSqlTime = (value: string | null | undefined) => {
  const raw = String(value ?? '').trim();
  if (!raw) return null;

  const twentyFour = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (twentyFour) {
    const hours = Number(twentyFour[1]);
    const minutes = Number(twentyFour[2]);
    const seconds = Number(twentyFour[3] ?? '0');
    if (hours > 23 || minutes > 59 || seconds > 59) return null;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  const twelve = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (twelve) {
    let hours = Number(twelve[1]) % 12;
    if (twelve[4].toUpperCase() === 'PM') hours += 12;
    const minutes = Number(twelve[2]);
    const seconds = Number(twelve[3] ?? '0');
    if (minutes > 59 || seconds > 59) return null;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return null;
};

/*
 * This function is used to define the buildChitGroupPayload type.
*/
export const buildChitGroupPayload = (values: ChitGroupFormValues) => ({
  groupCode: String(values.groupCode ?? '').trim() || null,
  groupName: String(values.groupName ?? '').trim(),
  branchId: Number(values.branchId),
  chitType: values.chitType,
  groupCategory: String(values.groupCategory ?? '').trim() || null,
  numberOfMembers: Number(values.numberOfMembers),
  groupStartDate: values.groupStartDate,
  groupStatus: values.groupStatus,
  description: String(values.description ?? '').trim() || null,
  remarks: encodeRemarksMeta(String(values.remarks ?? ''), {
    regNumber: values.regNumber,
    regDate: values.regDate,
    chitSeries: values.chitSeries,
    chitNo: values.chitNo,
    psoNumber: values.psoNumber,
    psoDate: values.psoDate,
    companyChitNo: values.companyChitNo,
    noAuctionInstalment: values.noAuctionInstalment,
    maxCeilingPercent: values.maxCeilingPercent || values.maximumBidPercentage,
    penaltyNpsPercent: values.penaltyNpsPercent,
    penaltyPsPercent: values.penaltyPsPercent,
    roundDividend: values.roundDividend,
    accountPostingAll: values.accountPostingAll,
    accountPostingAuction: values.accountPostingAuction,
    accountPostingPayments: values.accountPostingPayments,
    accountPostingReceipts: values.accountPostingReceipts,
    auctionsPerMonth: values.auctionsPerMonth,
    auctionWeekNo: values.auctionWeekNo,
    auctionTimeTo: toSqlTime(values.auctionTimeTo) ?? values.auctionTimeTo,
    fdrNumber: values.fdrNumber,
    fdrDate: values.fdrDate,
    fdrAmount: values.fdrAmount,
    fdrMaturityAmount: values.fdrMaturityAmount,
    fdrMaturityDate: values.fdrMaturityDate,
    fdrInterestPeriod: values.fdrInterestPeriod,
    fdrRateOfInterest: values.fdrRateOfInterest,
    fdrBankName: values.fdrBankName,
    sendSms: values.sendSms,
  }),
  showOnWebsite: Boolean(values.showOnWebsite),
  groupManagerId: values.groupManagerId ? Number(values.groupManagerId) : null,
  assignedAgentId: values.assignedAgentId ? Number(values.assignedAgentId) : null,
  supportingDocuments: values.supportingDocuments || null,
  financial: {
    totalChitValue: optionalNumber(values.totalChitValue),
    monthlySubscriptionAmount: optionalNumber(values.monthlySubscriptionAmount),
    chitDurationMonths: optionalNumber(values.chitDurationMonths),
    commissionPercentage: optionalNumber(values.commissionPercentage) ?? 0,
    foremanCommission: optionalNumber(values.foremanCommission),
    gstPercentage: optionalNumber(values.gstPercentage),
    latePaymentPenalty:
      optionalNumber(values.latePaymentPenalty) ?? optionalNumber(values.penaltyNpsPercent),
    latePaymentPenaltyType: values.latePaymentPenaltyType || 'Percentage',
    minimumBidPercentage: optionalNumber(values.minimumBidPercentage),
    maximumBidPercentage:
      optionalNumber(values.maximumBidPercentage) ?? optionalNumber(values.maxCeilingPercent),
  },
  auction: {
    auctionType: values.auctionType || null,
    auctionFrequency: values.auctionFrequency || null,
    auctionDay: values.auctionDay || null,
    auctionTime: toSqlTime(values.auctionTime),
    auctionLocation: String(values.auctionLocation ?? '').trim() || null,
    minimumBid: optionalNumber(values.minimumBid),
    maximumBid: optionalNumber(values.maximumBid),
    bidIncrementAmount: optionalNumber(values.bidIncrementAmount),
    dividendDistribution: values.dividendDistribution || null,
  },
  enrollment: {
    enrollmentStartDate: values.enrollmentStartDate || null,
    enrollmentEndDate: values.enrollmentEndDate || null,
    maximumMembers: optionalNumber(values.maximumMembers),
    allowNewEnrollment: values.allowNewEnrollment,
    requireGuarantor: values.requireGuarantor,
    requireKyc: values.requireKyc,
    allowMemberTransfer: values.allowMemberTransfer,
  },
  accounts: {
    collectionAccountId: values.collectionAccountId
      ? Number(values.collectionAccountId)
      : null,
    liabilityAccountId: values.liabilityAccountId ? Number(values.liabilityAccountId) : null,
    commissionIncomeAccountId: values.commissionIncomeAccountId
      ? Number(values.commissionIncomeAccountId)
      : null,
    penaltyIncomeAccountId: values.penaltyIncomeAccountId
      ? Number(values.penaltyIncomeAccountId)
      : null,
    dividendPayableAccountId: values.dividendPayableAccountId
      ? Number(values.dividendPayableAccountId)
      : null,
    auctionPrizePayableAccountId: values.auctionPrizePayableAccountId
      ? Number(values.auctionPrizePayableAccountId)
      : null,
  },
});

/*
 * This function is used to define the ChitGroupListFilters type.
*/
export type ChitGroupListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  chitType?: string;
  groupStatus?: string;
  startDateFrom?: string;
  startDateTo?: string;
  endDateFrom?: string;
  endDateTo?: string;
};

export const chitGroupApi = {
  list: (options: ChitGroupListFilters = {}) =>
    api.get('/chit-groups', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: ChitGroupListRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  uploadSupportingDocument: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/chit-groups/supporting-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) =>
        unwrapApiData<{ fileName: string; filePath: string }>(response.data)
      );
  },

  get: (groupId: number) =>
    api
      .get(`/chit-groups/${groupId}`)
      .then((response) => unwrapApiData<ChitGroupDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/chit-groups', payload)
      .then((response) =>
        unwrapApiData<{ groupId: number; groupCode: string }>(response.data)
      ),

  update: (groupId: number, payload: Record<string, unknown>) =>
    api
      .put(`/chit-groups/${groupId}`, payload)
      .then((response) => unwrapApiData<{ groupId: number }>(response.data)),

  deactivate: (groupId: number) =>
    api
      .patch(`/chit-groups/${groupId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ groupId: number; groupStatus: ChitGroupStatus }>(response.data)
      ),

  setWebsiteVisibility: (groupId: number, showOnWebsite: boolean) =>
    api
      .patch(`/chit-groups/${groupId}/website`, { showOnWebsite })
      .then((response) => unwrapApiData<{ groupId: number; showOnWebsite: boolean }>(response.data)),

  remove: (groupId: number) =>
    api
      .delete(`/chit-groups/${groupId}`)
      .then((response) => unwrapApiData<{ groupId: number }>(response.data)),
};
