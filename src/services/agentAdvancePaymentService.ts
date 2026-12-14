/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent advance payment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AgentAdvanceAgentLookup type.
*/
export type AgentAdvanceAgentLookup = {
  agentId: number;
  agentCode: string;
  agentName: string;
  panLast4: string | null;
  isStaff: boolean;
};

/*
 * This function is used to define the AgentAdvancePaymentRecord type.
*/
export type AgentAdvancePaymentRecord = {
  paymentId: number;
  branchId: number;
  branchName: string | null;
  paymentSeries: string;
  paymentNo: number;
  agentId: number | null;
  agentName: string;
  paymentDate: string | null;
  accountId: number | null;
  accountName: string | null;
  narration: string | null;
  tdsDeduction: number;
  receiptAdj: number;
  amount: number;
  chequeNumber: string | null;
  chequeDate: string | null;
  status: string;
};

/*
 * This function is used to define the AgentAdvancePaymentFormValues type.
*/
export type AgentAdvancePaymentFormValues = {
  branchId: string;
  paymentSeries: string;
  paymentNo: string;
  agentId: string;
  agentName: string;
  paymentDate: string;
  accountId: string;
  accountName: string;
  narration: string;
  tdsDeduction: string;
  receiptAdj: string;
  amount: string;
  chequeNumber: string;
  chequeDate: string;
};

/*
 * This function is used to define the emptyAgentAdvancePaymentForm type.
*/
export const emptyAgentAdvancePaymentForm = (): AgentAdvancePaymentFormValues => ({
  branchId: '',
  paymentSeries: 'ACA',
  paymentNo: '',
  agentId: '',
  agentName: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  narration: '',
  tdsDeduction: '0',
  receiptAdj: '0',
  amount: '',
  chequeNumber: '',
  chequeDate: '',
});

/*
 * This function is used to define the recordToAgentAdvancePaymentForm type.
*/
export const recordToAgentAdvancePaymentForm = (
  record: AgentAdvancePaymentRecord
): AgentAdvancePaymentFormValues => ({
  branchId: String(record.branchId || ''),
  paymentSeries: record.paymentSeries || 'ACA',
  paymentNo: String(record.paymentNo ?? ''),
  agentId: record.agentId != null ? String(record.agentId) : '',
  agentName: record.agentName ?? '',
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  narration: record.narration ?? '',
  tdsDeduction: String(record.tdsDeduction ?? 0),
  receiptAdj: String(record.receiptAdj ?? 0),
  amount: String(record.amount ?? ''),
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
});

/*
 * This function is used to define the buildAgentAdvancePaymentPayload type.
*/
export const buildAgentAdvancePaymentPayload = (values: AgentAdvancePaymentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  paymentSeries: values.paymentSeries.trim() || 'ACA',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  agentId: values.agentId ? Number(values.agentId) : null,
  agentName: values.agentName.trim() || null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  narration: values.narration.trim() || null,
  tdsDeduction: Number(values.tdsDeduction || 0),
  receiptAdj: Number(values.receiptAdj || 0),
  amount: Number(values.amount || 0),
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
});

export const agentAdvancePaymentApi = {
  agentsLookup: (branchId: number, includeStaff = false) =>
    api
      .get('/agent-advance-payments/agents-lookup', {
        params: { branchId, includeStaff: includeStaff ? '1' : '0' },
      })
      .then((r) => unwrapApiData<AgentAdvanceAgentLookup[]>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/agent-advance-payments', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: AgentAdvancePaymentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/agent-advance-payments/${id}`)
      .then((r) => unwrapApiData<AgentAdvancePaymentRecord>(r.data)),

  nextNumber: (branchId: number, series = 'ACA') =>
    api
      .get('/agent-advance-payments/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/agent-advance-payments', payload).then((r) => unwrapApiData<{ paymentId: number }>(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/agent-advance-payments/${id}`, payload)
      .then((r) => unwrapApiData<{ paymentId: number }>(r.data)),

  remove: (id: number) =>
    api.delete(`/agent-advance-payments/${id}`).then((r) => unwrapApiData(r.data)),
};