import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SubscriptionRefundRecord type.
*/
export type SubscriptionRefundRecord = {
  refundId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  refundDate: string | null;
  makePayment: boolean;
  authorizedBy: string | null;
  reasons: string | null;
  enrollmentDate: string | null;
  paidUpTo: string | null;
  subscriptionAmount: number;
  charges: number;
  netPayable: number;
  memberAddress: string | null;
  status: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the SubscriptionRefundPreview type.
*/
export type SubscriptionRefundPreview = {
  groupMemberId: number;
  groupId: number;
  branchId: number;
  ticketNumber: string | null;
  subscriberName: string;
  fatherHusbandName: string | null;
  enrollmentDate: string | null;
  paidUpTo: string | null;
  subscriptionAmount: number;
  charges: number;
  netPayable: number;
  memberAddress: string | null;
  groupCode: string | null;
  groupName: string | null;
};

/*
 * This function is used to define the SubscriptionRefundFormValues type.
*/
export type SubscriptionRefundFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  subscriberName: string;
  fatherHusbandName: string;
  refundDate: string;
  makePayment: boolean;
  authorizedBy: string;
  reasons: string;
  enrollmentDate: string;
  paidUpTo: string;
  subscriptionAmount: string;
  charges: string;
  netPayable: string;
  memberAddress: string;
};

/*
 * This function is used to define the emptySubscriptionRefundForm type.
*/
export const emptySubscriptionRefundForm = (): SubscriptionRefundFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  subscriberName: '',
  fatherHusbandName: '',
  refundDate: new Date().toISOString().slice(0, 10),
  makePayment: true,
  authorizedBy: '',
  reasons: '',
  enrollmentDate: '',
  paidUpTo: '',
  subscriptionAmount: '0',
  charges: '0',
  netPayable: '0',
  memberAddress: '',
});

/*
 * This function is used to define the recordToRefundForm type.
*/
export const recordToRefundForm = (
  record: SubscriptionRefundRecord
): SubscriptionRefundFormValues => ({
  branchId: record.branchId ? String(record.branchId) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  subscriberName: record.subscriberName ?? '',
  fatherHusbandName: '',
  refundDate: record.refundDate ? String(record.refundDate).slice(0, 10) : '',
  makePayment: Boolean(record.makePayment),
  authorizedBy: record.authorizedBy ?? '',
  reasons: record.reasons ?? '',
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
  paidUpTo: record.paidUpTo ?? '',
  subscriptionAmount: String(record.subscriptionAmount ?? 0),
  charges: String(record.charges ?? 0),
  netPayable: String(record.netPayable ?? 0),
  memberAddress: record.memberAddress ?? '',
});

/*
 * This function is used to define the buildRefundPayload type.
*/
export const buildRefundPayload = (values: SubscriptionRefundFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  subscriberName: values.subscriberName.trim() || null,
  refundDate: values.refundDate || null,
  makePayment: values.makePayment,
  authorizedBy: values.authorizedBy.trim() || null,
  reasons: values.reasons.trim() || null,
  enrollmentDate: values.enrollmentDate || null,
  paidUpTo: values.paidUpTo.trim() || null,
  subscriptionAmount: Number(values.subscriptionAmount || 0),
  charges: Number(values.charges || 0),
  netPayable: Number(values.netPayable || 0),
});

export const subscriptionRefundApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/subscription-refunds', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SubscriptionRefundRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (refundId: number) =>
    api
      .get(`/subscription-refunds/${refundId}`)
      .then((response) => unwrapApiData<SubscriptionRefundRecord>(response.data)),

  preview: (groupId: number, ticketNumber: string) =>
    api
      .get('/subscription-refunds/preview', { params: { groupId, ticketNumber } })
      .then((response) => unwrapApiData<SubscriptionRefundPreview>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/subscription-refunds', payload)
      .then((response) => unwrapApiData<{ refundId: number }>(response.data)),

  update: (refundId: number, payload: Record<string, unknown>) =>
    api
      .put(`/subscription-refunds/${refundId}`, payload)
      .then((response) => unwrapApiData<{ refundId: number }>(response.data)),

  cancel: (refundId: number) =>
    api
      .patch(`/subscription-refunds/${refundId}/cancel`)
      .then((response) => unwrapApiData<{ refundId: number; status: string }>(response.data)),

  remove: (refundId: number) =>
    api
      .delete(`/subscription-refunds/${refundId}`)
      .then((response) => unwrapApiData<{ refundId: number; status: string }>(response.data)),
};
