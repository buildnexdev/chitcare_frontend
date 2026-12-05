import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type ChitGroupStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Active'
  | 'Completed'
  | 'Closed';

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
  totalChitValue: number | null;
  monthlySubscriptionAmount: number | null;
  chitDurationMonths: number | null;
  hasTransactions: boolean;
};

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
};

export const emptyChitGroupForm = (): ChitGroupFormValues => ({
  groupCode: '',
  groupName: '',
  branchId: '',
  chitType: 'Monthly',
  groupCategory: 'Regular Chit',
  numberOfMembers: '',
  groupStartDate: '',
  groupEndDate: '',
  groupStatus: 'Draft',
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
});

export const detailToChitGroupForm = (detail: ChitGroupDetail): ChitGroupFormValues => ({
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
      ? ''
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
  remarks: detail.remarks ?? '',
  supportingDocuments: detail.supportingDocuments ?? '',
});

const optionalNumber = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
};

export const buildChitGroupPayload = (values: ChitGroupFormValues) => ({
  groupCode: values.groupCode.trim() || null,
  groupName: values.groupName.trim(),
  branchId: Number(values.branchId),
  chitType: values.chitType,
  groupCategory: values.groupCategory.trim() || null,
  numberOfMembers: Number(values.numberOfMembers),
  groupStartDate: values.groupStartDate,
  groupStatus: values.groupStatus,
  description: values.description.trim() || null,
  remarks: values.remarks.trim() || null,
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
    latePaymentPenalty: optionalNumber(values.latePaymentPenalty),
    latePaymentPenaltyType: values.latePaymentPenaltyType || null,
    minimumBidPercentage: optionalNumber(values.minimumBidPercentage),
    maximumBidPercentage: optionalNumber(values.maximumBidPercentage),
  },
  auction: {
    auctionType: values.auctionType || null,
    auctionFrequency: values.auctionFrequency || null,
    auctionDay: values.auctionDay || null,
    auctionTime: values.auctionTime || null,
    auctionLocation: values.auctionLocation.trim() || null,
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
};
