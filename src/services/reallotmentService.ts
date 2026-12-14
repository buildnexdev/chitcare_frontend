import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ReallotmentRecord type.
*/
export type ReallotmentRecord = {
  reallotmentId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  reallotmentDate: string | null;
  authorizedBy: string | null;
  remarks: string | null;
  enrollmentDate: string | null;
  removedDate: string | null;
  runningInstallment: string | null;
  subPayable: number;
  paidAmount: number;
  balancePayable: number;
  prevOtherCharges: number;
  netPayable: number;
  removalId: number | null;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the ReallotmentFormValues type.
*/
export type ReallotmentFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  subscriberName: string;
  reallotmentDate: string;
  authorizedBy: string;
  remarks: string;
  enrollmentDate: string;
  removedDate: string;
  removalId: string;
  removalAuthorizedBy: string;
  removalReasons: string;
  removalSubscriptionAmount: string;
  removalCharges: string;
  removalBoc: string;
  removalNetPayable: string;
  runningInstallment: string;
  subPayable: string;
  paidAmount: string;
  balancePayable: string;
  prevOtherCharges: string;
  netPayable: string;
  paidUpTo: string;
  memberAddress: string;
  memberStatus: string;
};

/*
 * This function is used to define the emptyReallotmentForm type.
*/
export const emptyReallotmentForm = (): ReallotmentFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  subscriberName: '',
  reallotmentDate: new Date().toISOString().slice(0, 10),
  authorizedBy: '',
  remarks: '',
  enrollmentDate: '',
  removedDate: '',
  removalId: '',
  removalAuthorizedBy: '',
  removalReasons: '',
  removalSubscriptionAmount: '0',
  removalCharges: '0',
  removalBoc: '0',
  removalNetPayable: '0',
  runningInstallment: '',
  subPayable: '0',
  paidAmount: '0',
  balancePayable: '0',
  prevOtherCharges: '0',
  netPayable: '0',
  paidUpTo: '',
  memberAddress: '',
  memberStatus: '',
});

/*
 * This function is used to define the recordToReallotmentForm type.
*/
export const recordToReallotmentForm = (record: ReallotmentRecord): ReallotmentFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: String(record.groupId || ''),
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  subscriberName: record.subscriberName ?? '',
  reallotmentDate: record.reallotmentDate ? String(record.reallotmentDate).slice(0, 10) : '',
  authorizedBy: record.authorizedBy ?? '',
  remarks: record.remarks ?? '',
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
  removedDate: record.removedDate ? String(record.removedDate).slice(0, 10) : '',
  removalId: record.removalId ? String(record.removalId) : '',
  removalAuthorizedBy: '',
  removalReasons: '',
  removalSubscriptionAmount: '0',
  removalCharges: '0',
  removalBoc: '0',
  removalNetPayable: '0',
  runningInstallment: record.runningInstallment ?? '',
  subPayable: String(record.subPayable ?? 0),
  paidAmount: String(record.paidAmount ?? 0),
  balancePayable: String(record.balancePayable ?? 0),
  prevOtherCharges: String(record.prevOtherCharges ?? 0),
  netPayable: String(record.netPayable ?? 0),
  paidUpTo: '',
  memberAddress: record.memberAddress ?? '',
  memberStatus: '',
});

/*
 * This function is used to define the buildReallotmentPayload type.
*/
export const buildReallotmentPayload = (values: ReallotmentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  subscriberName: values.subscriberName.trim() || null,
  reallotmentDate: values.reallotmentDate || null,
  authorizedBy: values.authorizedBy.trim() || null,
  remarks: values.remarks.trim() || null,
  enrollmentDate: values.enrollmentDate || null,
  removedDate: values.removedDate || null,
  removalId: values.removalId ? Number(values.removalId) : null,
  runningInstallment: values.runningInstallment.trim() || null,
  subPayable: Number(values.subPayable || 0),
  paidAmount: Number(values.paidAmount || 0),
  balancePayable: Number(values.balancePayable || 0),
  prevOtherCharges: Number(values.prevOtherCharges || 0),
  netPayable: Number(values.netPayable || 0),
});

export const reallotmentApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/reallotments', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: ReallotmentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/reallotments/${id}`).then((r) => unwrapApiData<ReallotmentRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/reallotments/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api.post('/reallotments', payload).then((r) => unwrapApiData<{ reallotmentId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/reallotments/${id}`, payload)
      .then((r) => unwrapApiData<{ reallotmentId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/reallotments/${id}`).then((r) => unwrapApiData<{ reallotmentId: number }>(r.data)),
};