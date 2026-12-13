import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import type { CompanyInfo } from './accountReportService';

export const CONSOLIDATION_POSITIONS = ['NPS', 'SB', 'PS', 'SF'] as const;
export type ConsolidationPosition = (typeof CONSOLIDATION_POSITIONS)[number];
export const GROUP_CHOICES = ['Running', 'Closed', 'Both'] as const;
export type GroupChoice = (typeof GROUP_CHOICES)[number];

export type ConsolidationLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{ groupId: number; groupCode: string; groupName: string; branchId: number }>;
};

type ReportHeader = { company: CompanyInfo; branchName: string };

export type PositionCell = { count: number; outstanding: number };

export type ConsolidationMember = {
  ticketNumber: string;
  subscriberName: string;
  phone: string;
  position: ConsolidationPosition;
  paidUpTo: number;
  dueInst: number;
  demand: number;
  paid: number;
  lessAtCr: number;
  outstanding: number;
};

type DuesTotals = {
  tickets: number;
  defaulters: number;
  dueInst: number;
  demand: number;
  paid: number;
  lessAtCr: number;
  outstanding: number;
  positions: Record<ConsolidationPosition, PositionCell>;
};

export type ConsolidationGroupRow = DuesTotals & {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  commencementDate: string | null;
  chitValue: number;
  monthlyInst: number;
  duration: number;
  runningInst: number;
  members?: ConsolidationMember[];
};

export type GroupWiseResult = ReportHeader & {
  asOnDate: string;
  data: ConsolidationGroupRow[];
  totals: DuesTotals;
};

export type TrialBalanceRow = {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  chitValue: number;
  subscriptions: number;
  dividendCredit: number;
  prizePaid: number;
  commission: number;
  prizePending: number;
  debit: number;
  credit: number;
  balance: number;
};

export type TrialBalanceResult = ReportHeader & {
  asOnDate: string;
  data: TrialBalanceRow[];
  totals: Omit<TrialBalanceRow, 'sno' | 'groupId' | 'groupCode' | 'groupName' | 'branchName' | 'chitValue'>;
};

type ModeTotals = { receipts: number; cash: number; cheque: number; online: number; charges: number; total: number };

export type CollectionRow = ModeTotals & {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  ticketsPaid: number;
};

export type CollectionResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: CollectionRow[];
  totals: ModeTotals & { ticketsPaid: number };
};

export type DayToDayRow = ModeTotals & { sno: number; date: string; groupCount: number; cumulative: number };

export type DayToDayResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: DayToDayRow[];
  totals: ModeTotals & { days: number; average: number };
};

export type RecoveryRow = {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  tickets: number;
  openingArrears: number;
  currentDemand: number;
  totalDemand: number;
  collected: number;
  closingArrears: number;
  recoveryPct: number;
};

export type RecoveryResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: RecoveryRow[];
  totals: Omit<RecoveryRow, 'sno' | 'groupId' | 'groupCode' | 'groupName' | 'branchName'>;
};

export type AuctionTurnoverRow = {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  commencementDate: string | null;
  chitValue: number;
  duration: number;
  members: number;
  enrolled: number;
  auctions: number;
  lastAuction: string | null;
  turnover: number;
  bidAmount: number;
  commission: number;
  dividend: number;
  prizePayable: number;
  prizePaid: number;
};

export type AuctionTurnoverResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: AuctionTurnoverRow[];
  totals: Pick<
    AuctionTurnoverRow,
    'chitValue' | 'enrolled' | 'auctions' | 'turnover' | 'bidAmount' | 'commission' | 'dividend' | 'prizePayable' | 'prizePaid'
  >;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const consolidationReportApi = {
  lookups: () => get<ConsolidationLookups>('/consolidation-reports/lookups'),
  groupWise: (params: Record<string, unknown>) =>
    get<GroupWiseResult>('/consolidation-reports/group-wise', params),
  groupTrialBalance: (params: Record<string, unknown>) =>
    get<TrialBalanceResult>('/consolidation-reports/group-trial-balance', params),
  collection: (params: Record<string, unknown>) =>
    get<CollectionResult>('/consolidation-reports/collection', params),
  dayToDay: (params: Record<string, unknown>) =>
    get<DayToDayResult>('/consolidation-reports/day-to-day', params),
  recoveryAnalysis: (params: Record<string, unknown>) =>
    get<RecoveryResult>('/consolidation-reports/recovery-analysis', params),
  auctionTurnover: (params: Record<string, unknown>) =>
    get<AuctionTurnoverResult>('/consolidation-reports/auction-turnover', params),
};
