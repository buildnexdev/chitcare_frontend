import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the MemberRemovalRecord type.
*/
export type MemberRemovalRecord = {
  removalId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  removalDate: string | null;
  makePayment: boolean;
  authorizedBy: string | null;
  reasons: string | null;
  enrollmentDate: string | null;
  paidUpTo: string | null;
  subscriptionAmount: number;
  charges: number;
  boc: number;
  fortified: number;
  netPayable: number;
  ucpl: string | null;
  mrcl: string | null;
  memberAddress: string | null;
  status: string;
};

/*
 * This function is used to define the MemberRemovalFormValues type.
*/
export type MemberRemovalFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  subscriberName: string;
  removalDate: string;
  makePayment: boolean;
  authorizedBy: string;
  reasons: string;
  enrollmentDate: string;
  paidUpTo: string;
  subscriptionAmount: string;
  charges: string;
  boc: string;
  fortified: string;
  netPayable: string;
  ucpl: string;
  mrcl: string;
  memberAddress: string;
};

/*
 * This function is used to define the emptyMemberRemovalForm type.
*/
export const emptyMemberRemovalForm = (): MemberRemovalFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  subscriberName: '',
  removalDate: new Date().toISOString().slice(0, 10),
  makePayment: false,
  authorizedBy: '',
  reasons: '',
  enrollmentDate: '',
  paidUpTo: '',
  subscriptionAmount: '0',
  charges: '0',
  boc: '0',
  fortified: '0',
  netPayable: '0',
  ucpl: '',
  mrcl: '',
  memberAddress: '',
});

/*
 * This function is used to define the recordToMemberRemovalForm type.
*/
export const recordToMemberRemovalForm = (
  record: MemberRemovalRecord
): MemberRemovalFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: String(record.groupId || ''),
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  subscriberName: record.subscriberName ?? '',
  removalDate: record.removalDate ? String(record.removalDate).slice(0, 10) : '',
  makePayment: Boolean(record.makePayment),
  authorizedBy: record.authorizedBy ?? '',
  reasons: record.reasons ?? '',
  enrollmentDate: record.enrollmentDate ? String(record.enrollmentDate).slice(0, 10) : '',
  paidUpTo: record.paidUpTo ?? '',
  subscriptionAmount: String(record.subscriptionAmount ?? 0),
  charges: String(record.charges ?? 0),
  boc: String(record.boc ?? 0),
  fortified: String(record.fortified ?? 0),
  netPayable: String(record.netPayable ?? 0),
  ucpl: record.ucpl ?? '',
  mrcl: record.mrcl ?? '',
  memberAddress: record.memberAddress ?? '',
});

/*
 * This function is used to define the buildMemberRemovalPayload type.
*/
export const buildMemberRemovalPayload = (values: MemberRemovalFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  subscriberName: values.subscriberName.trim() || null,
  removalDate: values.removalDate || null,
  makePayment: values.makePayment,
  authorizedBy: values.authorizedBy.trim() || null,
  reasons: values.reasons.trim() || null,
  enrollmentDate: values.enrollmentDate || null,
  paidUpTo: values.paidUpTo.trim() || null,
  subscriptionAmount: Number(values.subscriptionAmount || 0),
  charges: Number(values.charges || 0),
  boc: Number(values.boc || 0),
  fortified: Number(values.fortified || 0),
  netPayable: Number(values.netPayable || 0),
  ucpl: values.ucpl.trim() || null,
  mrcl: values.mrcl.trim() || null,
});

export const memberRemovalApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/member-removals', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: MemberRemovalRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/member-removals/${id}`).then((r) => unwrapApiData<MemberRemovalRecord>(r.data)),
  preview: (groupId: number, ticketNumber: string) =>
    api
      .get('/member-removals/preview', { params: { groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/member-removals', payload)
      .then((r) => unwrapApiData<{ removalId: number }>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/member-removals/${id}`, payload)
      .then((r) => unwrapApiData<{ removalId: number }>(r.data)),
  remove: (id: number) =>
    api.delete(`/member-removals/${id}`).then((r) => unwrapApiData<{ removalId: number }>(r.data)),
};
