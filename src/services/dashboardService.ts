import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type DashboardActivity = {
  id: string;
  type: string;
  title: string;
  detail: string | null;
  occurredAt: string | null;
};

export type DashboardBranchSummary = {
  branchId: number;
  branchCode: string | null;
  branchName: string;
  memberCount: number;
  groupCount: number;
};

export type DashboardStatusCount = {
  status: string;
  count: number;
};

export type DashboardMonthTrend = {
  month: string;
  label: string;
  amount: number;
};

export type DashboardSummary = {
  totalMembers: number;
  activeChitGroups: number;
  totalChitGroups: number;
  totalBranches: number;
  totalAgents: number;
  pendingApprovals: number;
  todayAuctions: number;
  todayCollection: number;
  thisMonthCollection: number;
  lastMonthCollection: number;
  totalCollection: number;
  totalOutstanding: number;
  monthlyTrend: DashboardMonthTrend[];
  recentActivities: DashboardActivity[];
  branchSummary: DashboardBranchSummary[];
  groupsByStatus: DashboardStatusCount[];
};

export type FinancialYearLookup = {
  financialYearId: number;
  yearCode: string | null;
  yearName: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string | null;
};

export const fetchDashboardSummary = async (): Promise<DashboardSummary> => {
  const response = await api.get('/dashboard');
  const data = unwrapApiData<Partial<DashboardSummary>>(response.data);
  return {
    totalMembers: Number(data.totalMembers ?? 0),
    activeChitGroups: Number(data.activeChitGroups ?? 0),
    totalChitGroups: Number(data.totalChitGroups ?? 0),
    totalBranches: Number(data.totalBranches ?? 0),
    totalAgents: Number(data.totalAgents ?? 0),
    pendingApprovals: Number(data.pendingApprovals ?? 0),
    todayAuctions: Number(data.todayAuctions ?? 0),
    todayCollection: Number(data.todayCollection ?? 0),
    thisMonthCollection: Number(data.thisMonthCollection ?? 0),
    lastMonthCollection: Number(data.lastMonthCollection ?? 0),
    totalCollection: Number(data.totalCollection ?? 0),
    totalOutstanding: Number(data.totalOutstanding ?? 0),
    monthlyTrend: Array.isArray(data.monthlyTrend) ? data.monthlyTrend : [],
    recentActivities: Array.isArray(data.recentActivities) ? data.recentActivities : [],
    branchSummary: Array.isArray(data.branchSummary) ? data.branchSummary : [],
    groupsByStatus: Array.isArray(data.groupsByStatus) ? data.groupsByStatus : [],
  };
};

export type DashboardPeriod = 'day' | 'week' | 'month' | 'year' | 'custom';

export type BusinessCollectionPoint = {
  key: string;
  label: string;
  collection: number;
  business: number;
  receipts: number;
};

export type BusinessCollectionReport = {
  period: DashboardPeriod;
  from: string;
  to: string;
  bucket: 'hour' | 'day' | 'week' | 'month';
  collectionTotal: number;
  businessTotal: number;
  receiptCount: number;
  newMembers: number;
  newGroups: number;
  averageTicket: number;
  series: BusinessCollectionPoint[];
};

export type MasterEntityKey =
  | 'members'
  | 'chitGroups'
  | 'enrollments'
  | 'selfChits'
  | 'guarantors'
  | 'accounts'
  | 'staff'
  | 'banks';

export type MasterCardTotals = {
  total: number;
  active: number;
  inactive: number;
  newInPeriod: number;
};

export type MasterTrendPoint = {
  key: string;
  label: string;
  members: number;
  enrollments: number;
  guarantors: number;
};

export type MasterBranchRow = {
  branchId: number;
  branchName: string;
  members: number;
  chitGroups: number;
  enrollments: number;
  staff: number;
};

export type MastersDashboard = {
  from: string;
  to: string;
  bucket: 'day' | 'week' | 'month';
  cards: Record<MasterEntityKey, MasterCardTotals>;
  trend: MasterTrendPoint[];
  groupsByStatus: DashboardStatusCount[];
  enrollmentsByApproval: DashboardStatusCount[];
  guarantorsByVerification: DashboardStatusCount[];
  branchSummary: MasterBranchRow[];
};

const MASTER_KEYS: MasterEntityKey[] = [
  'members',
  'chitGroups',
  'enrollments',
  'selfChits',
  'guarantors',
  'accounts',
  'staff',
  'banks',
];

export const fetchMastersDashboard = async (params: {
  from: string;
  to: string;
  branchId?: number;
}): Promise<MastersDashboard> => {
  const response = await api.get('/dashboard/masters', { params });
  const data = unwrapApiData<Partial<MastersDashboard>>(response.data);
  const cards = {} as MastersDashboard['cards'];
  for (const key of MASTER_KEYS) {
    const card = data.cards?.[key];
    cards[key] = {
      total: Number(card?.total ?? 0),
      active: Number(card?.active ?? 0),
      inactive: Number(card?.inactive ?? 0),
      newInPeriod: Number(card?.newInPeriod ?? 0),
    };
  }
  return {
    from: String(data.from ?? params.from),
    to: String(data.to ?? params.to),
    bucket: data.bucket ?? 'day',
    cards,
    trend: Array.isArray(data.trend) ? data.trend : [],
    groupsByStatus: Array.isArray(data.groupsByStatus) ? data.groupsByStatus : [],
    enrollmentsByApproval: Array.isArray(data.enrollmentsByApproval)
      ? data.enrollmentsByApproval
      : [],
    guarantorsByVerification: Array.isArray(data.guarantorsByVerification)
      ? data.guarantorsByVerification
      : [],
    branchSummary: Array.isArray(data.branchSummary) ? data.branchSummary : [],
  };
};

export type TransactionCardKey =
  | 'memberCollection'
  | 'advanceReceipts'
  | 'auctions'
  | 'bidPayments'
  | 'refunds'
  | 'agentPayouts'
  | 'accountReceipts'
  | 'accountPayments'
  | 'chequesReceived'
  | 'penalties';

export type TransactionCard = {
  available: boolean;
  amount: number;
  count: number;
  prevAmount: number;
  prevCount: number;
  split: Array<{ label: string; amount: number; count: number }>;
};

export type TransactionAmountCount = {
  status: string;
  count: number;
  amount: number;
};

export type TransactionTrendPoint = {
  key: string;
  label: string;
  collection: number;
  payments: number;
};

export type TransactionGroupRow = {
  groupId: number;
  groupCode: string | null;
  groupName: string;
  collection: number;
  receipts: number;
};

export type TransactionBranchRow = {
  branchId: number;
  branchName: string;
  collection: number;
  payments: number;
  receipts: number;
};

export type TransactionRecentRow = {
  type: string;
  flow: 'in' | 'out' | 'none';
  refNo: string;
  date: string | null;
  party: string | null;
  amount: number;
  path: string;
};

export type TransactionsDashboard = {
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  bucket: 'day' | 'week' | 'month';
  cards: Record<TransactionCardKey, TransactionCard>;
  trend: TransactionTrendPoint[];
  receiptsByMode: TransactionAmountCount[];
  paymentMix: TransactionAmountCount[];
  vouchersByType: TransactionAmountCount[];
  receivedChequesByStatus: TransactionAmountCount[];
  issuedChequesByStatus: TransactionAmountCount[];
  topGroups: TransactionGroupRow[];
  branchSummary: TransactionBranchRow[];
  recent: TransactionRecentRow[];
};

const TRANSACTION_CARD_KEYS: TransactionCardKey[] = [
  'memberCollection',
  'advanceReceipts',
  'auctions',
  'bidPayments',
  'refunds',
  'agentPayouts',
  'accountReceipts',
  'accountPayments',
  'chequesReceived',
  'penalties',
];

const toAmountCounts = (value: unknown): TransactionAmountCount[] =>
  Array.isArray(value)
    ? value.map((row: Partial<TransactionAmountCount>) => ({
        status: String(row.status ?? 'Unknown'),
        count: Number(row.count ?? 0),
        amount: Number(row.amount ?? 0),
      }))
    : [];

export const fetchTransactionsDashboard = async (params: {
  from: string;
  to: string;
  branchId?: number;
}): Promise<TransactionsDashboard> => {
  const response = await api.get('/dashboard/transactions', { params });
  const data = unwrapApiData<Partial<TransactionsDashboard>>(response.data);
  const cards = {} as TransactionsDashboard['cards'];
  for (const key of TRANSACTION_CARD_KEYS) {
    const card = data.cards?.[key];
    cards[key] = {
      available: Boolean(card?.available),
      amount: Number(card?.amount ?? 0),
      count: Number(card?.count ?? 0),
      prevAmount: Number(card?.prevAmount ?? 0),
      prevCount: Number(card?.prevCount ?? 0),
      split: Array.isArray(card?.split)
        ? card.split.map((item) => ({
            label: String(item.label ?? ''),
            amount: Number(item.amount ?? 0),
            count: Number(item.count ?? 0),
          }))
        : [],
    };
  }
  return {
    from: String(data.from ?? params.from),
    to: String(data.to ?? params.to),
    prevFrom: String(data.prevFrom ?? ''),
    prevTo: String(data.prevTo ?? ''),
    bucket: data.bucket ?? 'day',
    cards,
    trend: Array.isArray(data.trend)
      ? data.trend.map((point) => ({
          key: String(point.key ?? ''),
          label: String(point.label ?? ''),
          collection: Number(point.collection ?? 0),
          payments: Number(point.payments ?? 0),
        }))
      : [],
    receiptsByMode: toAmountCounts(data.receiptsByMode),
    paymentMix: toAmountCounts(data.paymentMix),
    vouchersByType: toAmountCounts(data.vouchersByType),
    receivedChequesByStatus: toAmountCounts(data.receivedChequesByStatus),
    issuedChequesByStatus: toAmountCounts(data.issuedChequesByStatus),
    topGroups: Array.isArray(data.topGroups)
      ? data.topGroups.map((row) => ({
          groupId: Number(row.groupId),
          groupCode: row.groupCode ?? null,
          groupName: String(row.groupName ?? ''),
          collection: Number(row.collection ?? 0),
          receipts: Number(row.receipts ?? 0),
        }))
      : [],
    branchSummary: Array.isArray(data.branchSummary)
      ? data.branchSummary.map((row) => ({
          branchId: Number(row.branchId),
          branchName: String(row.branchName ?? ''),
          collection: Number(row.collection ?? 0),
          payments: Number(row.payments ?? 0),
          receipts: Number(row.receipts ?? 0),
        }))
      : [],
    recent: Array.isArray(data.recent)
      ? data.recent.map((row) => ({
          type: String(row.type ?? ''),
          flow: row.flow === 'in' || row.flow === 'out' ? row.flow : 'none',
          refNo: String(row.refNo ?? ''),
          date: row.date ?? null,
          party: row.party ?? null,
          amount: Number(row.amount ?? 0),
          path: String(row.path ?? ''),
        }))
      : [],
  };
};

export const fetchActiveFinancialYear = async (): Promise<FinancialYearLookup | null> => {
  const response = await api.get('/dashboard/lookups/financial-year');
  return unwrapApiData<FinancialYearLookup | null>(response.data);
};

export const fetchBusinessCollection = async (options: {
  period: DashboardPeriod;
  from?: string;
  to?: string;
}): Promise<BusinessCollectionReport> => {
  const response = await api.get('/dashboard/business-collection', {
    params: {
      period: options.period,
      from: options.from || undefined,
      to: options.to || undefined,
    },
  });
  const data = unwrapApiData<Partial<BusinessCollectionReport>>(response.data);
  return {
    period: (data.period as DashboardPeriod) || options.period,
    from: String(data.from ?? options.from ?? ''),
    to: String(data.to ?? options.to ?? ''),
    bucket: (data.bucket as BusinessCollectionReport['bucket']) || 'day',
    collectionTotal: Number(data.collectionTotal ?? 0),
    businessTotal: Number(data.businessTotal ?? 0),
    receiptCount: Number(data.receiptCount ?? 0),
    newMembers: Number(data.newMembers ?? 0),
    newGroups: Number(data.newGroups ?? 0),
    averageTicket: Number(data.averageTicket ?? 0),
    series: Array.isArray(data.series)
      ? data.series.map((item) => ({
          key: String(item.key ?? ''),
          label: String(item.label ?? ''),
          collection: Number(item.collection ?? 0),
          business: Number(item.business ?? 0),
          receipts: Number(item.receipts ?? 0),
        }))
      : [],
  };
};
