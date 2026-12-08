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

export const fetchActiveFinancialYear = async (): Promise<FinancialYearLookup | null> => {
  const response = await api.get('/dashboard/lookups/financial-year');
  return unwrapApiData<FinancialYearLookup | null>(response.data);
};
