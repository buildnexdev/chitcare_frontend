/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent commission payment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AgentCommissionPaymentRecord type.
*/
export type AgentCommissionPaymentRecord = {
  paymentId: number;
  branchId: number;
  branchName: string | null;
  paymentSeries: string;
  paymentNo: number;
  billId: number | null;
  billSeries: string | null;
  billNo: number | null;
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
  billDate: string | null;
  billGrossAmount: number;
  status: string;
};

/*
 * This function is used to define the AgentCommissionBillPreview type.
*/
export type AgentCommissionBillPreview = {
  billId: number;
  branchId: number;
  agentId: number | null;
  agentName: string;
  billSeries: string;
  billNo: number;
  billDate: string | null;
  billGrossAmount: number;
  tdsAmount: number;
  finalBillAmount: number;
  status: string;
};

/*
 * This function is used to define the AgentCommissionPaymentFormValues type.
*/
export type AgentCommissionPaymentFormValues = {
  branchId: string;
  paymentSeries: string;
  paymentNo: string;
  billSeries: string;
  billNo: string;
  billId: string;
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
  billDate: string;
  billGrossAmount: string;
};

/*
 * This function is used to define the emptyAgentCommissionPaymentForm type.
*/
export const emptyAgentCommissionPaymentForm = (): AgentCommissionPaymentFormValues => ({
  branchId: '',
  paymentSeries: 'ACP',
  paymentNo: '',
  billSeries: 'AGCOM',
  billNo: '',
  billId: '',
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
  billDate: '',
  billGrossAmount: '0',
});

/*
 * This function is used to define the recordToAgentCommissionPaymentForm type.
*/
export const recordToAgentCommissionPaymentForm = (
  record: AgentCommissionPaymentRecord
): AgentCommissionPaymentFormValues => ({
  branchId: String(record.branchId || ''),
  paymentSeries: record.paymentSeries || 'ACP',
  paymentNo: String(record.paymentNo ?? ''),
  billSeries: record.billSeries || 'AGCOM',
  billNo: record.billNo != null ? String(record.billNo) : '',
  billId: record.billId != null ? String(record.billId) : '',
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
  billDate: record.billDate ? String(record.billDate).slice(0, 10) : '',
  billGrossAmount: String(record.billGrossAmount ?? 0),
});

/*
 * This function is used to define the buildAgentCommissionPaymentPayload type.
*/
export const buildAgentCommissionPaymentPayload = (values: AgentCommissionPaymentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  paymentSeries: values.paymentSeries.trim() || 'ACP',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  billId: values.billId ? Number(values.billId) : null,
  billSeries: values.billSeries.trim() || 'AGCOM',
  billNo: values.billNo ? Number(values.billNo) : null,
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
  billDate: values.billDate || null,
  billGrossAmount: Number(values.billGrossAmount || 0),
});

export const agentCommissionPaymentApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/agent-commission-payments', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: AgentCommissionPaymentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/agent-commission-payments/${id}`)
      .then((r) => unwrapApiData<AgentCommissionPaymentRecord>(r.data)),

  previewBill: (branchId: number, billSeries: string, billNo: number) =>
    api
      .get('/agent-commission-payments/preview-bill', {
        params: { branchId, billSeries, billNo },
      })
      .then((r) => unwrapApiData<AgentCommissionBillPreview>(r.data)),

  nextNumber: (branchId: number, series = 'ACP') =>
    api
      .get('/agent-commission-payments/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/agent-commission-payments', payload)
      .then((r) => unwrapApiData<{ paymentId: number }>(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/agent-commission-payments/${id}`, payload)
      .then((r) => unwrapApiData<{ paymentId: number }>(r.data)),

  remove: (id: number) =>
    api.delete(`/agent-commission-payments/${id}`).then((r) => unwrapApiData(r.data)),
};