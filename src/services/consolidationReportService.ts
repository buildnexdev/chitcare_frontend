/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the consolidation report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import type { CompanyInfo } from './accountReportService';

export const CONSOLIDATION_POSITIONS = ['NPS', 'SB', 'PS', 'SF'] as const;

/*
 * This function is used to define the ConsolidationPosition type.
*/
export type ConsolidationPosition = (typeof CONSOLIDATION_POSITIONS)[number];
export const GROUP_CHOICES = ['Running', 'Closed', 'Both'] as const;

/*
 * This function is used to define the GroupChoice type.
*/
export type GroupChoice = (typeof GROUP_CHOICES)[number];

/*
 * This function is used to define the ConsolidationLookups type.
*/
export type ConsolidationLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{ groupId: number; groupCode: string; groupName: string; branchId: number }>;
};

/*
 * This function is used to define the ReportHeader type.
*/
type ReportHeader = { company: CompanyInfo; branchName: string };

/*
 * This function is used to define the PositionCell type.
*/
export type PositionCell = { count: number; outstanding: number };

/*
 * This function is used to define the ConsolidationMember type.
*/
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

/*
 * This function is used to define the DuesTotals type.
*/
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

/*
 * This function is used to define the ConsolidationGroupRow type.
*/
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

/*
 * This function is used to define the GroupWiseResult type.
*/
export type GroupWiseResult = ReportHeader & {
  asOnDate: string;
  data: ConsolidationGroupRow[];
  totals: DuesTotals;
};

/*
 * This function is used to define the TrialBalanceRow type.
*/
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

/*
 * This function is used to define the TrialBalanceResult type.
*/
export type TrialBalanceResult = ReportHeader & {
  asOnDate: string;
  data: TrialBalanceRow[];
  totals: Omit<TrialBalanceRow, 'sno' | 'groupId' | 'groupCode' | 'groupName' | 'branchName' | 'chitValue'>;
};

/*
 * This function is used to define the ModeTotals type.
*/
type ModeTotals = { receipts: number; cash: number; cheque: number; online: number; charges: number; total: number };

/*
 * This function is used to define the CollectionRow type.
*/
export type CollectionRow = ModeTotals & {
  sno: number;
  groupId: number;
  groupCode: string;
  groupName: string;
  branchName: string;
  ticketsPaid: number;
};

/*
 * This function is used to define the CollectionResult type.
*/
export type CollectionResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: CollectionRow[];
  totals: ModeTotals & { ticketsPaid: number };
};

/*
 * This function is used to define the DayToDayRow type.
*/
export type DayToDayRow = ModeTotals & { sno: number; date: string; groupCount: number; cumulative: number };

/*
 * This function is used to define the DayToDayResult type.
*/
export type DayToDayResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: DayToDayRow[];
  totals: ModeTotals & { days: number; average: number };
};

/*
 * This function is used to define the RecoveryRow type.
*/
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

/*
 * This function is used to define the RecoveryResult type.
*/
export type RecoveryResult = ReportHeader & {
  fromDate: string;
  toDate: string;
  data: RecoveryRow[];
  totals: Omit<RecoveryRow, 'sno' | 'groupId' | 'groupCode' | 'groupName' | 'branchName'>;
};

/*
 * This function is used to define the AuctionTurnoverRow type.
*/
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

/*
 * This function is used to define the AuctionTurnoverResult type.
*/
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
