import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const MEMBER_STATUSES = ['Pending', 'Active', 'Withdrawn'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const KYC_STATUSES = ['Pending', 'Verified'] as const;
export type KycStatus = (typeof KYC_STATUSES)[number];

export const APPROVAL_STATUSES = ['Pending', 'Approved', 'Rejected'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const GUARANTOR_VERIFICATION_STATUSES = [
  'Pending',
  'Verified',
  'Rejected',
] as const;
export type GuarantorVerificationStatus =
  (typeof GUARANTOR_VERIFICATION_STATUSES)[number];

export type GroupSubscriberHistoryItem = {
  historyId: number;
  changeType: string;
  fromStatus: string | null;
  toStatus: string | null;
  snapshot: Record<string, unknown> | null;
  remarks: string | null;
  changedBy: number | null;
  changedAt: string;
};

export type GroupSummary = {
  groupId: number;
  groupCode: string;
  groupName: string;
  branchId: number;
  branchName: string | null;
  branchCode?: string | null;
  chitValue: number | null;
  totalTickets: number;
  enrolledTickets: number;
  availableTickets: number;
  groupStatus: string;
  monthlySubscription: number | null;
  availableTicketNumbers: string[];
  agents?: Array<{ agentId: number; agentCode: string; agentName: string }>;
};

export type GroupSubscriberRecord = {
  groupMemberId: number;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  branchId: number | null;
  branchName: string | null;
  memberId: number;
  memberCode: string | null;
  memberName: string | null;
  mobileNumber: string | null;
  addressText: string | null;
  areaId: number | null;
  areaName: string | null;
  ticketNumber: string | null;
  enrollmentDate: string | null;
  subscriptionAmount: number | null;
  firstInstallmentDueDate: string | null;
  enrollmentFee: number | null;
  agentId: number | null;
  agentName: string | null;
  agentCode: string | null;
  guarantorId: number | null;
  guarantorName: string | null;
  guarantorCode: string | null;
  guarantorRelationship: string | null;
  guarantorContact: string | null;
  guarantorVerificationStatus: string | null;
  kycStatus: KycStatus | string;
  approvalStatus: ApprovalStatus | string;
  memberStatus: MemberStatus | string;
  paidInstallments: number;
  dueAmount: number | null;
  remarks: string | null;
  documentFileName: string | null;
  documentFilePath: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
  approvedAt: string | null;
  withdrawnAt: string | null;
  withdrawnRemarks: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  history?: GroupSubscriberHistoryItem[];
  groupSummary?: GroupSummary;
};

export type GroupSubscriberFormValues = {
  groupId: string;
  groupCode: string;
  groupName: string;
  branchId: string;
  branchName: string;
  chitValue: string;
  totalTickets: string;
  enrolledTickets: string;
  availableTickets: string;
  groupStatus: string;
  monthlySubscription: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  mobileNumber: string;
  addressText: string;
  areaId: string;
  areaName: string;
  agentId: string;
  ticketNumber: string;
  enrollmentDate: string;
  subscriptionAmount: string;
  firstInstallmentDueDate: string;
  enrollmentFee: string;
  guarantorId: string;
  guarantorName: string;
  guarantorRelationship: string;
  guarantorContact: string;
  guarantorVerificationStatus: string;
  kycStatus: string;
  remarks: string;
  approvalStatus: string;
  approvedByName: string;
  approvedAt: string;
  memberStatus: string;
  enrollmentDocument: File | null;
};

const sliceDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '';

export const emptyGroupSubscriberForm = (): GroupSubscriberFormValues => ({
  groupId: '',
  groupCode: '',
  groupName: '',
  branchId: '',
  branchName: '',
  chitValue: '',
  totalTickets: '',
  enrolledTickets: '',
  availableTickets: '',
  groupStatus: '',
  monthlySubscription: '',
  memberId: '',
  memberCode: '',
  memberName: '',
  mobileNumber: '',
  addressText: '',
  areaId: '',
  areaName: '',
  agentId: '',
  ticketNumber: '',
  enrollmentDate: new Date().toISOString().slice(0, 10),
  subscriptionAmount: '',
  firstInstallmentDueDate: '',
  enrollmentFee: '',
  guarantorId: '',
  guarantorName: '',
  guarantorRelationship: '',
  guarantorContact: '',
  guarantorVerificationStatus: 'Pending',
  kycStatus: 'Pending',
  remarks: '',
  approvalStatus: 'Pending',
  approvedByName: '',
  approvedAt: '',
  memberStatus: 'Pending',
  enrollmentDocument: null,
});

export const applyGroupSummaryToForm = async (
  summary: GroupSummary,
  setFieldValue: (field: string, value: unknown) => unknown,
  options: { setSubscriptionDefault?: boolean } = {}
) => {
  const setSubscriptionDefault = options.setSubscriptionDefault !== false;
  await setFieldValue('groupId', String(summary.groupId));
  await setFieldValue('groupCode', summary.groupCode ?? '');
  await setFieldValue('groupName', summary.groupName ?? '');
  await setFieldValue('branchId', summary.branchId ? String(summary.branchId) : '');
  await setFieldValue(
    'branchName',
    summary.branchName
      ? `${summary.branchName}${summary.branchCode ? ` (${summary.branchCode})` : ''}`
      : ''
  );
  await setFieldValue(
    'chitValue',
    summary.chitValue != null ? String(summary.chitValue) : ''
  );
  await setFieldValue('totalTickets', String(summary.totalTickets ?? ''));
  await setFieldValue('enrolledTickets', String(summary.enrolledTickets ?? ''));
  await setFieldValue('availableTickets', String(summary.availableTickets ?? ''));
  await setFieldValue('groupStatus', summary.groupStatus ?? '');
  await setFieldValue(
    'monthlySubscription',
    summary.monthlySubscription != null ? String(summary.monthlySubscription) : ''
  );
  if (setSubscriptionDefault && summary.monthlySubscription != null) {
    await setFieldValue('subscriptionAmount', String(summary.monthlySubscription));
  }
};

export const recordToGroupSubscriberForm = (
  record: GroupSubscriberRecord
): GroupSubscriberFormValues => ({
  groupId: record.groupId ? String(record.groupId) : '',
  groupCode: record.groupCode ?? '',
  groupName: record.groupName ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  branchName: record.branchName ?? '',
  chitValue: '',
  totalTickets: '',
  enrolledTickets: '',
  availableTickets: '',
  groupStatus: '',
  monthlySubscription: '',
  memberId: record.memberId ? String(record.memberId) : '',
  memberCode: record.memberCode ?? '',
  memberName: record.memberName ?? '',
  mobileNumber: record.mobileNumber ?? '',
  addressText: record.addressText ?? '',
  areaId: record.areaId ? String(record.areaId) : '',
  areaName: record.areaName ?? '',
  agentId: record.agentId ? String(record.agentId) : '',
  ticketNumber: record.ticketNumber ?? '',
  enrollmentDate: sliceDate(record.enrollmentDate),
  subscriptionAmount:
    record.subscriptionAmount != null ? String(record.subscriptionAmount) : '',
  firstInstallmentDueDate: sliceDate(record.firstInstallmentDueDate),
  enrollmentFee: record.enrollmentFee != null ? String(record.enrollmentFee) : '',
  guarantorId: record.guarantorId ? String(record.guarantorId) : '',
  guarantorName: record.guarantorName ?? '',
  guarantorRelationship: record.guarantorRelationship ?? '',
  guarantorContact: record.guarantorContact ?? '',
  guarantorVerificationStatus: record.guarantorVerificationStatus ?? 'Pending',
  kycStatus: record.kycStatus ?? 'Pending',
  remarks: record.remarks ?? '',
  approvalStatus: record.approvalStatus ?? 'Pending',
  approvedByName: record.approvedByName ?? '',
  approvedAt: sliceDate(record.approvedAt),
  memberStatus: record.memberStatus ?? 'Pending',
  enrollmentDocument: null,
});

export const buildGroupSubscriberFormData = (values: GroupSubscriberFormValues) => {
  const formData = new FormData();
  formData.append('groupId', values.groupId);
  formData.append('memberId', values.memberId);
  formData.append('ticketNumber', values.ticketNumber.trim());
  formData.append('enrollmentDate', values.enrollmentDate);
  formData.append('subscriptionAmount', values.subscriptionAmount);
  formData.append('firstInstallmentDueDate', values.firstInstallmentDueDate);
  formData.append('enrollmentFee', values.enrollmentFee.trim());
  formData.append('agentId', values.agentId);
  formData.append('areaId', values.areaId);
  formData.append('mobileNumber', values.mobileNumber.trim());
  formData.append('addressText', values.addressText.trim());
  formData.append('guarantorId', values.guarantorId);
  formData.append('guarantorRelationship', values.guarantorRelationship.trim());
  formData.append('guarantorContact', values.guarantorContact.trim());
  formData.append('guarantorVerificationStatus', values.guarantorVerificationStatus);
  formData.append('kycStatus', values.kycStatus);
  formData.append('remarks', values.remarks.trim());
  if (values.enrollmentDocument) {
    formData.append('enrollmentDocument', values.enrollmentDocument);
  }
  return formData;
};

/** Resolve `/uploads/...` paths against the API host (not the web origin). */
export const resolveUploadUrl = (filePath: string | null | undefined) => {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath)) return filePath;
  const apiBase = String(import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(
    /\/$/,
    ''
  );
  const origin = apiBase.replace(/\/api$/i, '');
  const path = filePath.startsWith('/') ? filePath : `/${filePath}`;
  return `${origin}${path}`;
};

export type GroupSubscriberListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  groupId?: number;
  branchId?: number;
  agentId?: number;
  memberStatus?: string;
  kycStatus?: string;
  guarantorStatus?: string;
  enrollmentDateFrom?: string;
  enrollmentDateTo?: string;
};

export const groupSubscriberApi = {
  groupSummary: (groupId: number) =>
    api
      .get(`/group-subscribers/lookups/group-summary/${groupId}`)
      .then((response) => unwrapApiData<GroupSummary>(response.data)),

  list: (params: GroupSubscriberListParams = {}) =>
    api.get('/group-subscribers', { params }).then(
      (response) =>
        unwrapApiData<{
          data: GroupSubscriberRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  get: (groupMemberId: number) =>
    api
      .get(`/group-subscribers/${groupMemberId}`)
      .then((response) => unwrapApiData<GroupSubscriberRecord>(response.data)),

  create: (formData: FormData) =>
    api
      .post('/group-subscribers', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) =>
        unwrapApiData<{ groupMemberId: number }>(response.data)
      ),

  update: (groupMemberId: number, formData: FormData) =>
    api
      .put(`/group-subscribers/${groupMemberId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  assignTicket: (groupMemberId: number, ticketNumber: string) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/assign-ticket`, { ticketNumber })
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  changeAgent: (groupMemberId: number, agentId: number) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/change-agent`, { agentId })
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  updateGuarantor: (
    groupMemberId: number,
    payload: {
      guarantorId?: number | null;
      guarantorRelationship?: string;
      guarantorContact?: string;
      guarantorVerificationStatus?: string;
    }
  ) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/guarantor`, payload)
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  verifyKyc: (
    groupMemberId: number,
    payload: { kycStatus: string; remarks?: string }
  ) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/verify-kyc`, payload)
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  approve: (groupMemberId: number, remarks?: string) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/approve`, { remarks })
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),

  withdraw: (groupMemberId: number, remarks?: string) =>
    api
      .patch(`/group-subscribers/${groupMemberId}/withdraw`, { remarks })
      .then((response) => unwrapApiData<{ groupMemberId: number }>(response.data)),
};
