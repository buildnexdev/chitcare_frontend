/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal payment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the RemovalPaymentRecord type.
*/
export type RemovalPaymentRecord = {
  paymentId: number;
  branchId: number;
  branchName: string | null;
  removalId: number | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  cancelMember: string;
  paymentSeries: string;
  paymentNo: number;
  paymentDate: string | null;
  accountId: number | null;
  accountName: string | null;
  boc: number;
  inclCharges: number;
  forfeited: number;
  amount: number;
  narration: string | null;
  chequeNumber: string | null;
  chequeDate: string | null;
  subscriptionPaid: number;
  stampsOther: number;
  receiptAdjustment: number;
  paidAmt: number;
  netPayable: number;
  enrollmentDate: string | null;
  cancelledOn: string | null;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the RemovalPaymentFormValues type.
*/
export type RemovalPaymentFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  removalId: string;
  groupMemberId: string;
  cancelMember: string;
  paymentSeries: string;
  paymentNo: string;
  paymentDate: string;
  accountId: string;
  accountName: string;
  boc: string;
  inclCharges: string;
  forfeited: string;
  amount: string;
  narration: string;
  chequeNumber: string;
  chequeDate: string;
  subscriptionPaid: string;
  stampsOther: string;
  receiptAdjustment: string;
  paidAmt: string;
  netPayable: string;
  enrollmentDate: string;
  cancelledOn: string;
  memberAddress: string;
};

/*
 * This function is used to define the emptyRemovalPaymentForm type.
*/
export const emptyRemovalPaymentForm = (): RemovalPaymentFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  removalId: '',
  groupMemberId: '',
  cancelMember: '',
  paymentSeries: 'CMP',
  paymentNo: '',
  paymentDate: new Date().toISOString().slice(0, 10),
  accountId: '',
  accountName: '',
  boc: '0',
  inclCharges: '0',
  forfeited: '0',
  amount: '',
  narration: '',
  chequeNumber: '',
  chequeDate: '',
  subscriptionPaid: '0',
  stampsOther: '0',
  receiptAdjustment: '0',
  paidAmt: '0',
  netPayable: '0',
  enrollmentDate: '',
  cancelledOn: '',
  memberAddress: '',
});

/*
 * This function is used to define the recordToRemovalPaymentForm type.
*/
export const recordToRemovalPaymentForm = (
  record: RemovalPaymentRecord
): RemovalPaymentFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  removalId: record.removalId ? String(record.removalId) : '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  cancelMember: record.cancelMember ?? '',
  paymentSeries: record.paymentSeries || 'CMP',
  paymentNo: String(record.paymentNo ?? ''),
  paymentDate: record.paymentDate ? String(record.paymentDate).slice(0, 10) : '',
  accountId: record.accountId ? String(record.accountId) : '',
  accountName: record.accountName ?? '',
  boc: String(record.boc ?? 0),
  inclCharges: String(record.inclCharges ?? 0),
  forfeited: String(record.forfeited ?? 0),
  amount: String(record.amount ?? ''),
  narration: record.narration ?? '',
  chequeNumber: record.chequeNumber ?? '',
  chequeDate: record.chequeDate ? String(record.chequeDate).slice(0, 10) : '',
  subscriptionPaid: String(record.subscriptionPaid ?? 0),
  stampsOther: String(record.stampsOther ?? 0),
  receiptAdjustment: String(record.receiptAdjustment ?? 0),
  paidAmt: String(record.paidAmt ?? 0),
  netPayable: String(record.netPayable ?? 0),
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
  cancelledOn: record.cancelledOn ? String(record.cancelledOn).slice(0, 10) : '',
  memberAddress: record.memberAddress ?? '',
});

/*
 * This function is used to define the buildRemovalPaymentPayload type.
*/
export const buildRemovalPaymentPayload = (values: RemovalPaymentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  removalId: values.removalId ? Number(values.removalId) : null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  cancelMember: values.cancelMember.trim() || null,
  paymentSeries: values.paymentSeries.trim() || 'CMP',
  paymentNo: values.paymentNo ? Number(values.paymentNo) : null,
  paymentDate: values.paymentDate || null,
  accountId: values.accountId ? Number(values.accountId) : null,
  accountName: values.accountName.trim() || null,
  boc: Number(values.boc || 0),
  inclCharges: Number(values.inclCharges || 0),
  forfeited: Number(values.forfeited || 0),
  amount: Number(values.amount || 0),
  narration: values.narration.trim() || null,
  chequeNumber: values.chequeNumber.trim() || null,
  chequeDate: values.chequeDate || null,
  subscriptionPaid: Number(values.subscriptionPaid || 0),
  stampsOther: Number(values.stampsOther || 0),
  receiptAdjustment: Number(values.receiptAdjustment || 0),
  paidAmt: Number(values.paidAmt || 0),
  netPayable: Number(values.netPayable || 0),
  enrollmentDate: values.enrollmentDate || null,
  cancelledOn: values.cancelledOn || null,
});

export const removalPaymentApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/removal-payments', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: RemovalPaymentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/removal-payments/${id}`).then((r) => unwrapApiData<RemovalPaymentRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/removal-payments/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  nextNumber: (branchId: number, series = 'CMP') =>
    api
      .get('/removal-payments/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ paymentSeries: string; paymentNo: number }>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/removal-payments', payload)
      .then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/removal-payments/${id}`, payload)
      .then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/removal-payments/${id}`).then((r) => unwrapApiData<{ paymentId: number }>(r.data)),
};