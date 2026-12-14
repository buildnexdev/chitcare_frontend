/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the collection report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the CollectionReportLookups type.
*/
export type CollectionReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
    chitType: string;
    groupStatus: string;
  }>;
  agents: Array<{
    agentId: number;
    agentCode: string;
    agentName: string;
    branchId: number | null;
  }>;
  reportOrders: string[];
  collectionModes: string[];
  dateRanges: string[];
  groupTypes: string[];
};

/*
 * This function is used to define the DailyCollectionRow type.
*/
export type DailyCollectionRow = {
  trNo: string;
  rectNo: string;
  chitRef: string;
  subName: string;
  cash: number;
  chequeDd: number;
  adjust: number;
  chqNo: string;
  discount: number;
  subscription: number;
  penalty: number;
  others: number;
};

/*
 * This function is used to define the DayToDayForm2Row type.
*/
export type DayToDayForm2Row = {
  rectDate: string | null;
  chitCollection: number;
  penalty: number;
  postage: number;
  bankCharges: number;
  chitRegnReceipt: number;
  total: number;
  dailyChitSuspense: number;
  monthlyChitSuspense: number;
  dividend: number;
};

/*
 * This function is used to define the MonthlyAnalysisLine type.
*/
export type MonthlyAnalysisLine = {
  sno: number | null;
  particular: string;
  midAmount: number | null;
  amount: number | null;
  isTotal?: boolean;
  isPercent?: boolean;
};

/*
 * This function is used to define the AgentWiseCollectionRow type.
*/
export type AgentWiseCollectionRow = {
  receiptDate: string | null;
  receiptNo: string;
  chitRef: string;
  subName: string;
  receiptAmt: number;
  chqNo: string;
  subAmt: number;
  penalty: number;
  stampMisc: number;
  others: number;
};

/*
 * This function is used to define the GroupWiseCollectionRow type.
*/
export type GroupWiseCollectionRow = {
  groupCode: string;
  groupId: number | null;
  rectDate: string | null;
  rectNo: string;
  mode: string;
  subscriberName: string;
  subAmt: number;
  others: number;
  rectAmt: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const collectionReportApi = {
  lookups: (branchId?: number) =>
    get<CollectionReportLookups>('/collection-reports/lookups', {
      branchId: branchId || undefined,
    }),

  dailyRegister: (params: Record<string, unknown>) =>
    get<{
      data: DailyCollectionRow[];
      totals: {
        cash: number;
        chequeDd: number;
        adjust: number;
        discount: number;
        subscription: number;
        penalty: number;
        others: number;
        grand: number;
      };
      count: number;
    }>('/collection-reports/daily-register', params),

  dayToDayForm2: (params: Record<string, unknown>) =>
    get<{
      data: DayToDayForm2Row[];
      totals: DayToDayForm2Row;
    }>('/collection-reports/day-to-day-form2', params),

  monthlyAnalysis: (params: Record<string, unknown>) =>
    get<{ lines: MonthlyAnalysisLine[]; totalCollection: number }>(
      '/collection-reports/monthly-analysis',
      params
    ),

  agentWise: (params: Record<string, unknown>) =>
    get<{
      data: AgentWiseCollectionRow[];
      totals: {
        receiptAmt: number;
        subAmt: number;
        penalty: number;
        stampMisc: number;
        others: number;
      };
    }>('/collection-reports/agent-wise', params),

  groupWise: (params: Record<string, unknown>) =>
    get<{
      data: GroupWiseCollectionRow[];
      totals: { subAmt: number; others: number; rectAmt: number };
    }>('/collection-reports/group-wise', params),

  obcOurAtOther: (params: Record<string, unknown>) =>
    get<{ data: ObcCollectionRow[]; totals: ObcTotals }>(
      '/collection-reports/obc-our-at-other',
      params
    ),

  obcOtherAtOur: (params: Record<string, unknown>) =>
    get<{ data: ObcCollectionRow[]; totals: ObcTotals }>(
      '/collection-reports/obc-other-at-our',
      params
    ),

  dcrSummary: (params: Record<string, unknown>) =>
    get<{ lines: DcrSummaryLine[] }>('/collection-reports/dcr-summary', params),

  dcrNew: (params: Record<string, unknown>) =>
    get<{
      groups: Array<{ group: string; rows: DcrNewRow[]; total: number }>;
      data: DcrNewRow[];
    }>('/collection-reports/dcr-new', params),

  monthWise: (params: Record<string, unknown>) =>
    get<{
      data: CollectionMonthWiseRow[];
      totals: Record<string, number>;
      financialYear: string;
    }>('/collection-reports/month-wise', params),
};

/*
 * This function is used to define the ObcCollectionRow type.
*/
export type ObcCollectionRow = {
  branchName: string;
  branchId: number;
  receiptNo: string;
  rectDate: string | null;
  chitReference: string;
  subscriberName: string;
  cash: number;
  cheque: number;
  chequeNo: string;
  bpAdj: number;
  discount: number;
  others: number;
  totalAmt: number;
};

/*
 * This function is used to define the ObcTotals type.
*/
export type ObcTotals = {
  cash: number;
  cheque: number;
  bpAdj: number;
  discount: number;
  others: number;
  totalAmt: number;
};

/*
 * This function is used to define the DcrSummaryLine type.
*/
export type DcrSummaryLine = {
  description: string;
  cash: number;
  cheque: number;
  bpAdj: number;
  sfCash: number;
  sfCheque: number;
  sfAdj: number;
  total: number;
  bold?: boolean;
};

/*
 * This function is used to define the DcrNewRow type.
*/
export type DcrNewRow = {
  refNo: string;
  gslNo: string;
  type: string;
  sn: number;
  group: string;
  subscriberName: string;
  amount: number;
  ticketNumber: string;
};

/*
 * This function is used to define the CollectionMonthWiseRow type.
*/
export type CollectionMonthWiseRow = {
  ticketNumber: string;
  subscriberName: string;
  apr: number;
  may: number;
  jun: number;
  jul: number;
  aug: number;
  sep: number;
  oct: number;
  nov: number;
  dec: number;
  jan: number;
  feb: number;
  mar: number;
  total: number;
};
