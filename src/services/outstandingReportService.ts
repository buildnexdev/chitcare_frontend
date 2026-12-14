/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the outstanding report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the OutstandingReportLookups type.
*/
export type OutstandingReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  groups: Array<{
    groupId: number;
    groupCode: string;
    groupName: string;
    branchId: number;
    groupStatus: string;
  }>;
  agents: Array<{
    agentId: number;
    agentCode: string;
    agentName: string;
    branchId: number | null;
  }>;
  selfChitPersons: Array<{
    selfChitId: number;
    memberId: number;
    memberName: string;
    memberCode: string;
    branchId: number;
  }>;
  areas: Array<{
    areaId: number;
    areaCode: string;
    areaName: string;
    branchId: number;
    city: string;
  }>;
  groupChoices: string[];
  memberStatuses: string[];
  areaCityModes: string[];
};

/*
 * This function is used to define the MonthTotals type.
*/
export type MonthTotals = {
  prevDue: number;
  month1: number;
  month2: number;
  month3: number;
  lessAtCr: number;
  netDue: number;
  penalty: number;
};

/*
 * This function is used to define the GroupWiseOutstandingMember type.
*/
export type GroupWiseOutstandingMember = {
  chitNo: string;
  subName: string;
  status: string;
  duesIns: string;
  prevDue: number;
  currentDue: number;
  netDue: number;
  dcBalance: number;
  agentCity: string;
};

/*
 * This function is used to define the AgentWiseOutstandingRow type.
*/
export type AgentWiseOutstandingRow = {
  sno: number;
  chitRef: string;
  subscriberName: string;
  status: string;
  inst: string;
  prevDue: number;
  month1: number;
  month2: number;
  month3: number;
  lessAtCr: number;
  netDue: number;
  phone: string;
  penalty: number;
  rinst: number;
  address?: string;
};

/*
 * This function is used to define the BusinessAgentOutstandingRow type.
*/
export type BusinessAgentOutstandingRow = AgentWiseOutstandingRow & {
  groupCode: string;
  cityName?: string;
};

/*
 * This function is used to define the AreaWiseOutstandingRow type.
*/
export type AreaWiseOutstandingRow = BusinessAgentOutstandingRow & {
  notice?: string;
};

/*
 * This function is used to define the AgentDefaultStatementRow type.
*/
export type AgentDefaultStatementRow = {
  sno: number;
  chitRef: string;
  subscriberName: string;
  inst: string;
  netDue: number;
  penalty: number;
  address: string;
};

/*
 * This function is used to define the MonthWiseOutstandingRow type.
*/
export type MonthWiseOutstandingRow = {
  sno: number;
  tkt: string;
  subscriberName: string;
  status: string;
  dueInst: string;
  prevDue: number;
  month1: number;
  month2: number;
  month3: number;
  lessAtCr: number;
  netDue: number;
  phone: string;
  penalty: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const outstandingReportApi = {
  lookups: (branchId?: number) =>
    get<OutstandingReportLookups>('/outstanding-reports/lookups', {
      branchId: branchId || undefined,
    }),

  groupWise: (params: Record<string, unknown>) =>
    get<{
      groups: Array<{
        groupId: number;
        groupCode: string;
        commencementDate: string | null;
        terminationDate: string | null;
        members: GroupWiseOutstandingMember[];
      }>;
      reportDate: string;
    }>('/outstanding-reports/group-wise', params),

  agentWise: (params: Record<string, unknown>) =>
    get<{
      data: AgentWiseOutstandingRow[];
      totals: {
        prevDue: number;
        month1: number;
        month2: number;
        month3: number;
        lessAtCr: number;
        netDue: number;
        penalty: number;
      };
      monthHeaders: string[];
    }>('/outstanding-reports/agent-wise', params),

  selfChitWise: (params: Record<string, unknown>) =>
    get<{
      data: AgentWiseOutstandingRow[];
      totals: {
        prevDue: number;
        month1: number;
        month2: number;
        month3: number;
        lessAtCr: number;
        netDue: number;
        penalty: number;
      };
      monthHeaders: string[];
      breakup: { nps: number; sb: number; ps: number; sf: number; total: number };
    }>('/outstanding-reports/self-chit-wise', params),

  groupWiseMonth: (params: Record<string, unknown>) =>
    get<{
      header: {
        groupName: string;
        auctionDay: string | null;
        auctionTime: string | null;
        chitAmount: number;
        runningInst: string;
        byeLawNo: string | null;
        installments: number;
        termDate: string | null;
        byeLawDate: string | null;
        commencementDate: string | null;
        reportDate: string;
      } | null;
      data: MonthWiseOutstandingRow[];
      totals: MonthTotals;
      monthHeaders: string[];
      positionBreakup: {
        nps: number;
        sb: number;
        ps: number;
        sf: number;
        total: number;
      };
    }>('/outstanding-reports/group-wise-month', params),

  businessAgentWise: (params: Record<string, unknown>) =>
    get<{
      data: BusinessAgentOutstandingRow[];
      groups: Array<{
        groupCode: string;
        rows: BusinessAgentOutstandingRow[];
        subtotal: MonthTotals;
      }>;
      totals: MonthTotals;
      monthHeaders: string[];
    }>('/outstanding-reports/business-agent-wise', params),

  areaWise: (params: Record<string, unknown>) =>
    get<{
      data: AreaWiseOutstandingRow[];
      groups: Array<{
        groupCode: string;
        rows: AreaWiseOutstandingRow[];
        subtotal: MonthTotals;
      }>;
      totals: MonthTotals;
      monthHeaders: string[];
    }>('/outstanding-reports/area-wise', params),

  agentDefaultStatement: (params: Record<string, unknown>) =>
    get<{
      data: AgentDefaultStatementRow[];
      totals: { netDue: number; penalty: number };
      meta: {
        zone: string;
        groups: string;
        order: string;
        reportOptions: string;
      };
    }>('/outstanding-reports/agent-default-statement', params),
};
