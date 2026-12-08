import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AgentReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  agents: Array<{ agentId: number; agentName: string; branchId: number | null }>;
  dateRanges: string[];
};

export type AgentCommissionPayableRow = {
  agentName: string;
  inst1: number;
  inst2: number;
  total: number;
};

export type AgentWiseEnrollRow = {
  chitReference: string;
  subscriberName: string;
  enrollDate: string | null;
  chitAmount: number;
  agentName: string;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const agentReportApi = {
  lookups: (branchId?: number) =>
    get<AgentReportLookups>('/agent-reports/lookups', {
      branchId: branchId || undefined,
    }),

  commissionPayable: (params: Record<string, unknown>) =>
    get<{
      data: AgentCommissionPayableRow[];
      totals: { inst1: number; inst2: number; total: number };
    }>('/agent-reports/commission-payable', params),

  agentWiseEnroll: (params: Record<string, unknown>) =>
    get<{ data: AgentWiseEnrollRow[]; totals: { chitAmount: number } }>(
      '/agent-reports/agent-wise-enroll',
      params
    ),

  ledgerSummary: (params: Record<string, unknown>) =>
    get<{
      data: AgentLedgerSummaryRow[];
      fromDate: string | null;
      toDate: string | null;
    }>('/agent-reports/ledger-summary', params),

  businessAgent: (params: Record<string, unknown>) =>
    get<{
      data: BusinessAgentRow[];
      totals: { chitAmt: number; amount: number; tds: number; netAmt: number };
      agentName: string;
      reportDate: string | null;
      businessFrom: string | null;
      businessTo: string | null;
    }>('/agent-reports/business-agent', params),
};

export type AgentLedgerSummaryRow = {
  sno: number;
  agentName: string;
  openingBalanceProvision: number;
  openingBilling: number;
  currentProvision: number;
  tds: number;
  billing: number;
  payments: number;
  closingProvision: number;
  closingBilling: number;
};

export type BusinessAgentRow = {
  chitRef: string;
  memberName: string;
  rectDate: string | null;
  rectRef: string;
  mode: string;
  chitAmt: number;
  part: string;
  amount: number;
  tds: number;
  netAmt: number;
};