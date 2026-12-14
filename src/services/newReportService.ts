/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the new report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import type { CompanyInfo } from './accountReportService';

/*
 * This function is used to define the NewReportLookups type.
*/
export type NewReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  agents: Array<{ agentId: number; agentCode: string; agentName: string }>;
  dateRanges: string[];
  collectionModes: string[];
  groupStatuses: string[];
  personTypes: string[];
  reportOrders: string[];
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const newReportApi = {
  lookups: (branchId?: number) =>
    get<NewReportLookups>('/new-reports/lookups', branchId ? { branchId } : undefined),

  memberWiseOutstanding: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      memberName: string;
      memberAddress: string;
      asOnDate: string;
      data: Array<{
        sno: number;
        ticketNumber: string;
        type: string;
        ca: string;
        groupCode: string;
        prized: string;
        dueInst: number;
        prevDue: number;
        currentDue: number;
        netDue: number;
        dcBal: number;
        totDue: number;
      }>;
      totals: {
        prevDue: number;
        currentDue: number;
        netDue: number;
        dcBal: number;
        totDue: number;
      };
    }>('/new-reports/member-wise-outstanding', params),

  collectionAgentSummary: (params: Record<string, unknown>) =>
    get<{
      branchName: string;
      fromDate: string | null;
      toDate: string | null;
      cashRows: Array<{ sno: number; agentName: string; daily: number; monthly: number; total: number }>;
      chequeRows: Array<{ sno: number; agentName: string; daily: number; monthly: number; total: number }>;
      cashTotals: { daily: number; monthly: number; total: number };
      chequeTotals: { daily: number; monthly: number; total: number };
      comparison: {
        dailyCash: number;
        monthlyCash: number;
        totalCash: number;
        dailyCheque: number;
        monthlyCheque: number;
        totalCheque: number;
      };
      grandTotal: number;
    }>('/new-reports/collection-agent-summary', params),

  personsReport: (params: Record<string, unknown>) =>
    get<{
      data: Array<{
        personName: string;
        address: string;
        code: string;
        soDo: string;
        phone: string;
        activity: string;
      }>;
    }>('/new-reports/persons-report', params),

  subscriberDailyAccountCopy: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      subscriberName: string;
      fromDate: string | null;
      toDate: string | null;
      data: Array<{
        sno: number;
        rectDate: string | null;
        recNo: string;
        amountCollection: number;
        groupName: string;
        balanceAmount: number;
      }>;
      totals: { amountCollection: number; balanceAmount: number };
    }>('/new-reports/subscriber-daily-account-copy', params),

  advanceReceiptRegister: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      date: string | null;
      data: Array<{
        sno: number;
        trNo: string;
        recNo: string;
        mode: string;
        subscriberName: string;
        cash: number;
        cheque: number;
        rtgsNeft: number;
        amount: number;
      }>;
      totals: { cash: number; cheque: number; rtgsNeft: number; grand: number };
    }>('/new-reports/advance-receipt-register', params),

  advanceReceiptAdjustments: (params: Record<string, unknown>) =>
    get<{
      company: CompanyInfo;
      branchName: string;
      subscriberName: string;
      uptoDate: string | null;
      data: Array<{
        sno: number;
        receiptDate: string | null;
        receiptNo: string;
        amtCollection: number;
        amtAdjustment: number;
        balanceAmount: number;
        adjustDetails: string;
        highlight: boolean;
      }>;
      totals: { amtCollection: number; amtAdjustment: number; balanceAmount: number };
    }>('/new-reports/advance-receipt-adjustments', params),
};