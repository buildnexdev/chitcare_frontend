/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auction report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AuctionReportLookups type.
*/
export type AuctionReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
  }>;
  months: string[];
  years: string[];
  reportOrders: string[];
  dateRanges: string[];
  weekDays: string[];
  weekNos: string[];
};

/*
 * This function is used to define the DividendListRow type.
*/
export type DividendListRow = {
  sno: number;
  groupName: string;
  runIns: number;
  chitAmt: number;
  grossInst: number;
  instDvnd: number;
  netAmount: number;
  currentBid: number;
  cumDividend: number;
  cumSubscription: number;
  auctionTime: string;
};

/*
 * This function is used to define the BidRegister2Row type.
*/
export type BidRegister2Row = {
  sno: number;
  auctionNo: number;
  subscriberName: string;
  chitReference: string;
  runInst: number;
  auctionDate: string | null;
  bidAmt: number;
  bidPayable: number;
};

/*
 * This function is used to define the SbListRow type.
*/
export type SbListRow = {
  sno: number;
  chitRef: string;
  chitAmount: number;
  auctionDay: string;
  aucTime: string;
  aucNo: number;
  bidAmount: number;
  subscriberName: string;
  commDate: string | null;
  byeLawNo: string;
  instNo: number;
  dividend: number;
};

/*
 * This function is used to define the GuarantorListRow type.
*/
export type GuarantorListRow = {
  ticketNo: string;
  subscriberName: string;
  guarantors: string[];
  addresses: string[];
  guarantorText: string;
  addressText: string;
};

/*
 * This function is used to define the GroupWiseDividend2Row type.
*/
export type GroupWiseDividend2Row = {
  date: string | null;
  acnNo: number;
  custName: string;
  group: string;
  tktNo: string;
  chitAmt: number;
  auctionAmt: number;
  commission: number;
  dividend: number;
};

/*
 * This function is used to define the AuctionChartRow type.
*/
export type AuctionChartRow = {
  sno: number;
  groupName: string;
  chitAmount: number;
  auctionTime: string;
  aucNo: number;
  lmBid: number;
  eligibleMembers: string;
  cmBid: number;
  sBidder: string;
  dividend: number;
  instAmt: number;
  remarks: string;
};

/*
 * This function is used to define the FdrReleaseRow type.
*/
export type FdrReleaseRow = {
  auctionDate: string | null;
  auctionNo: number;
  subscriberName: string;
  chitNo: string;
  bidAmount: number;
  bidPayable: number;
  chequeNumber: string;
  chequeDate: string | null;
  bank: string;
  mfDate: string | null;
};

/*
 * This function is used to define the MinutesFillingRow type.
*/
export type MinutesFillingRow = {
  groupName: string;
  blawNo: string;
  acnNo: number;
  chitNo: string;
  subName: string;
  acnDate: string | null;
  chitAmount: number;
  bidAmt: number;
  bidPayable: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const auctionReportApi = {
  lookups: (branchId?: number) =>
    get<AuctionReportLookups>('/auction-reports/lookups', {
      branchId: branchId || undefined,
    }),

  dividendList: (params: Record<string, unknown>) =>
    get<{ data: DividendListRow[] }>('/auction-reports/dividend-list', params),

  bidRegister2: (params: Record<string, unknown>) =>
    get<{ data: BidRegister2Row[] }>('/auction-reports/bid-register-2', params),

  sbList: (params: Record<string, unknown>) =>
    get<{ data: SbListRow[] }>('/auction-reports/sb-list', params),

  guarantorsList: (params: Record<string, unknown>) =>
    get<{
      header: { town: string; group: string; date: string };
      data: GuarantorListRow[];
    }>('/auction-reports/guarantors-list', params),

  groupWiseDividend2: (params: Record<string, unknown>) =>
    get<{ data: GroupWiseDividend2Row[] }>(
      '/auction-reports/group-wise-dividend-2',
      params
    ),

  auctionChart: (params: Record<string, unknown>) =>
    get<{
      data: AuctionChartRow[];
      totals: {
        chitAmount: number;
        lmBid: number;
        cmBid: number;
        dividend: number;
        instAmt: number;
      };
    }>('/auction-reports/auction-chart', params),

  fdrReleaseStatement: (params: Record<string, unknown>) =>
    get<{
      data: FdrReleaseRow[];
      totals: { bidAmount: number; bidPayable: number };
    }>('/auction-reports/fdr-release-statement', params),

  minutesFillingRegister: (params: Record<string, unknown>) =>
    get<{
      data: MinutesFillingRow[];
      totals: { chitAmount: number; bidAmt: number; bidPayable: number };
    }>('/auction-reports/minutes-filling-register', params),
};
