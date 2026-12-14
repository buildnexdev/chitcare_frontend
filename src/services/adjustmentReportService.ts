/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the adjustment report service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AdjustmentReportLookups type.
*/
export type AdjustmentReportLookups = {
  branches: Array<{ branchId: number; branchName: string; branchCode: string }>;
  agents: Array<{
    agentId: number;
    agentCode: string;
    agentName: string;
    branchId: number | null;
  }>;
  dateRanges: string[];
  reportOrders: string[];
};

/*
 * This function is used to define the BpAdjustmentRow type.
*/
export type BpAdjustmentRow = {
  receiptDate: string | null;
  receiptNo: string;
  chitReference: string;
  subscriberName: string;
  rectAmt: number;
  bidderChitRef: string;
  subAmt: number;
  penalty: number;
  verifCharges: number;
};

/*
 * This function is used to define the AgentCommissionAdjRow type.
*/
export type AgentCommissionAdjRow = {
  sno: number;
  receiptDate: string | null;
  receiptNo: string;
  chitReference: string;
  subscriberName: string;
  agentName: string;
  rectAmt: number;
  subAmt: number;
  penalty: number;
  charges: number;
};

/*
 * This function is used to define the TransferAdjustmentRow type.
*/
export type TransferAdjustmentRow = {
  sno: number;
  receiptDate: string | null;
  receiptNo: string;
  chitReference: string;
  subName: string;
  rectAmt: number;
  transferFrom: string;
  subAmt: number;
  penalty: number;
  incCharges: number;
};

/*
 * This function is used to define the RemovalAdjustmentRow type.
*/
export type RemovalAdjustmentRow = {
  receiptDate: string | null;
  receiptNo: string;
  chitReference: string;
  subscriberName: string;
  adjustmentChitRef: string;
  subAmt: number;
  penalty: number;
  incCharges: number;
  others: number;
  rectAmt: number;
};

const get = async <T>(url: string, params?: Record<string, unknown>) => {
  const response = await api.get(url, { params });
  return unwrapApiData<T>(response.data);
};

export const adjustmentReportApi = {
  lookups: (branchId?: number) =>
    get<AdjustmentReportLookups>('/adjustment-reports/lookups', {
      branchId: branchId || undefined,
    }),

  bpAdjustment: (params: Record<string, unknown>) =>
    get<{
      data: BpAdjustmentRow[];
      totals: {
        rectAmt: number;
        subAmt: number;
        penalty: number;
        verifCharges: number;
      };
    }>('/adjustment-reports/bp-adjustment', params),

  agentCommission: (params: Record<string, unknown>) =>
    get<{
      data: AgentCommissionAdjRow[];
      totals: {
        rectAmt: number;
        subAmt: number;
        penalty: number;
        charges: number;
      };
    }>('/adjustment-reports/agent-commission', params),

  transferAdjustments: (params: Record<string, unknown>) =>
    get<{
      data: TransferAdjustmentRow[];
      totals: {
        rectAmt: number;
        subAmt: number;
        penalty: number;
        incCharges: number;
      };
      count: number;
    }>('/adjustment-reports/transfer-adjustments', params),

  removalAdjustments: (params: Record<string, unknown>) =>
    get<{
      data: RemovalAdjustmentRow[];
      totals: {
        subAmt: number;
        penalty: number;
        incCharges: number;
        others: number;
        rectAmt: number;
      };
    }>('/adjustment-reports/removal-adjustments', params),
};
