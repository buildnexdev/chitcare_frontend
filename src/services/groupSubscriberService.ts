/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group subscriber service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const MEMBER_STATUSES = ['Pending', 'Active', 'Withdrawn'] as const;

/*
 * This function is used to define the MemberStatus type.
*/
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const KYC_STATUSES = ['Pending', 'Verified'] as const;

/*
 * This function is used to define the KycStatus type.
*/
export type KycStatus = (typeof KYC_STATUSES)[number];

export const APPROVAL_STATUSES = ['Pending', 'Approved', 'Rejected'] as const;

/*
 * This function is used to define the ApprovalStatus type.
*/
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const GUARANTOR_VERIFICATION_STATUSES = [
  'Pending',
  'Verified',
  'Rejected',
] as const;

/*
 * This function is used to define the GuarantorVerificationStatus type.
*/
export type GuarantorVerificationStatus =
  (typeof GUARANTOR_VERIFICATION_STATUSES)[number];

/*
 * This function is used to define the GroupSubscriberHistoryItem type.
*/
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

/*
 * This function is used to define the GroupSummary type.
*/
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

/*
 * This function is used to define the GroupSubscriberRecord type.
*/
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
  enrollmentCode: string | null;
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

/*
 * This function is used to define the GroupSubscriberFormValues type.
*/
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
  removeDocument: boolean;
};

/*
 * This function is used to define the sliceDate type.
*/
const sliceDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '';

/*
 * This function is used to define the emptyGroupSubscriberForm type.
*/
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
  removeDocument: false,
});

/*
 * This function is used to define the applyGroupSummaryToForm type.
*/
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

/*
 * This function is used to define the recordToGroupSubscriberForm type.
*/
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
  removeDocument: false,
});

const ENROLL_META_START = '---ENROLL_META---';
const ENROLL_META_END = '---END_ENROLL_META---';

/*
 * This function is used to define the PaymentMode type.
*/
export type PaymentMode = 'Monthly' | 'Weekly' | 'Daily';

/*
 * This function is used to define the AddressCorr type.
*/
export type AddressCorr = 'Home' | 'Office';

/*
 * This function is used to define the IntimationCardMode type.
*/
export type IntimationCardMode = 'Post' | 'Hand' | 'Courier';

/*
 * This function is used to define the EnrollMeta type.
*/
export type EnrollMeta = {
  enrollBranchId?: number | null;
  paymentMode?: PaymentMode;
  businessAgentId?: number | null;
  collectionAgentId?: number | null;
  businessType?: string;
  addressCorr?: AddressCorr;
  subscriberEligible?: boolean;
  passBookIssued?: boolean;
  passBookDate?: string | null;
  chitAgreementReceived?: boolean;
  chitAgreementDate?: string | null;
  intimationCardSend?: boolean;
  intimationCardMode?: IntimationCardMode;
  nomineeName?: string;
  nomineeAge?: string;
  nomineeRelation?: string;
  nomineeFillSubscriberAddress?: boolean;
  nomineeDoorNo?: string;
  nomineeStreet?: string;
  nomineeAddress?: string;
  nomineeCity?: string;
  nomineeDistrict?: string;
  nomineeState?: string;
  nomineeCountry?: string;
  nomineePin?: string;
  nomineePhone?: string;
};

/*
 * This function is used to define the EnrollmentFormValues type.
*/
export type EnrollmentFormValues = GroupSubscriberFormValues & {
  enrollBranchId: string;
  paymentMode: PaymentMode;
  businessAgentId: string;
  collectionAgentId: string;
  businessType: string;
  addressCorr: AddressCorr;
  subscriberEligible: boolean;
  passBookIssued: boolean;
  passBookDate: string;
  chitAgreementReceived: boolean;
  chitAgreementDate: string;
  intimationCardSend: boolean;
  intimationCardMode: IntimationCardMode;
  nomineeName: string;
  nomineeAge: string;
  nomineeRelation: string;
  nomineeFillSubscriberAddress: boolean;
  nomineeDoorNo: string;
  nomineeStreet: string;
  nomineeAddress: string;
  nomineeCity: string;
  nomineeDistrict: string;
  nomineeState: string;
  nomineeCountry: string;
  nomineePin: string;
  nomineePhone: string;
};

/*
 * This function is used to define the stripEnrollMetaBlock type.
*/
const stripEnrollMetaBlock = (remarks: string) => {
  const start = remarks.indexOf(ENROLL_META_START);
  if (start === -1) return remarks.trim();
  const end = remarks.indexOf(ENROLL_META_END, start);
  if (end === -1) return remarks.slice(0, start).trim();
  return `${remarks.slice(0, start)}${remarks.slice(end + ENROLL_META_END.length)}`.trim();
};

/*
 * This function is used to define the parseEnrollMeta type.
*/
export const parseEnrollMeta = (remarks: string | null | undefined): EnrollMeta => {
  const text = remarks ?? '';
  const start = text.indexOf(ENROLL_META_START);
  const end = text.indexOf(ENROLL_META_END);
  if (start === -1 || end === -1 || end <= start) return {};
  const payload = text.slice(start + ENROLL_META_START.length, end).trim();
  try {
    return JSON.parse(payload) as EnrollMeta;
  } catch {
    return {};
  }
};

/*
 * This function is used to define the encodeEnrollMeta type.
*/
export const encodeEnrollMeta = (meta: EnrollMeta, baseRemarks = ''): string => {
  const visible = stripEnrollMetaBlock(baseRemarks);
  const block = `${ENROLL_META_START}\n${JSON.stringify(meta)}\n${ENROLL_META_END}`;
  return visible ? `${visible}\n\n${block}` : block;
};

/*
 * This function is used to define the emptyEnrollmentForm type.
*/
export const emptyEnrollmentForm = (): EnrollmentFormValues => ({
  ...emptyGroupSubscriberForm(),
  enrollBranchId: '',
  paymentMode: 'Monthly',
  businessAgentId: '',
  collectionAgentId: '',
  businessType: '',
  addressCorr: 'Home',
  subscriberEligible: true,
  passBookIssued: false,
  passBookDate: '',
  chitAgreementReceived: false,
  chitAgreementDate: '',
  intimationCardSend: false,
  intimationCardMode: 'Post',
  nomineeName: '',
  nomineeAge: '',
  nomineeRelation: '',
  nomineeFillSubscriberAddress: false,
  nomineeDoorNo: '',
  nomineeStreet: '',
  nomineeAddress: '',
  nomineeCity: '',
  nomineeDistrict: '',
  nomineeState: '',
  nomineeCountry: '',
  nomineePin: '',
  nomineePhone: '',
});

/*
 * This function is used to define the recordToEnrollmentForm type.
*/
export const recordToEnrollmentForm = (
  record: GroupSubscriberRecord
): EnrollmentFormValues => {
  const base = recordToGroupSubscriberForm(record);
  const meta = parseEnrollMeta(record.remarks);
  const userRemarks = stripEnrollMetaBlock(record.remarks ?? '');
  const collectionAgentId =
    meta.collectionAgentId != null
      ? String(meta.collectionAgentId)
      : record.agentId
        ? String(record.agentId)
        : '';
  const businessAgentId =
    meta.businessAgentId != null ? String(meta.businessAgentId) : '';

  return {
    ...base,
    remarks: userRemarks,
    enrollBranchId:
      meta.enrollBranchId != null
        ? String(meta.enrollBranchId)
        : record.branchId
          ? String(record.branchId)
          : '',
    paymentMode: meta.paymentMode ?? 'Monthly',
    businessAgentId,
    collectionAgentId,
    businessType: meta.businessType ?? '',
    addressCorr: meta.addressCorr ?? 'Home',
    subscriberEligible: meta.subscriberEligible !== false,
    passBookIssued: Boolean(meta.passBookIssued),
    passBookDate: meta.passBookDate ? sliceDate(meta.passBookDate) : '',
    chitAgreementReceived: Boolean(meta.chitAgreementReceived),
    chitAgreementDate: meta.chitAgreementDate ? sliceDate(meta.chitAgreementDate) : '',
    intimationCardSend: Boolean(meta.intimationCardSend),
    intimationCardMode: meta.intimationCardMode ?? 'Post',
    nomineeName: meta.nomineeName ?? '',
    nomineeAge: meta.nomineeAge ?? '',
    nomineeRelation: meta.nomineeRelation ?? '',
    nomineeFillSubscriberAddress: Boolean(meta.nomineeFillSubscriberAddress),
    nomineeDoorNo: meta.nomineeDoorNo ?? '',
    nomineeStreet: meta.nomineeStreet ?? '',
    nomineeAddress: meta.nomineeAddress ?? '',
    nomineeCity: meta.nomineeCity ?? '',
    nomineeDistrict: meta.nomineeDistrict ?? '',
    nomineeState: meta.nomineeState ?? '',
    nomineeCountry: meta.nomineeCountry ?? '',
    nomineePin: meta.nomineePin ?? '',
    nomineePhone: meta.nomineePhone ?? '',
  };
};

/*
 * This function is used to define the enrollmentValuesToMeta type.
*/
const enrollmentValuesToMeta = (values: EnrollmentFormValues): EnrollMeta => ({
  enrollBranchId: values.enrollBranchId ? Number(values.enrollBranchId) : null,
  paymentMode: values.paymentMode,
  businessAgentId: values.businessAgentId ? Number(values.businessAgentId) : null,
  collectionAgentId: values.collectionAgentId ? Number(values.collectionAgentId) : null,
  businessType: values.businessType.trim() || undefined,
  addressCorr: values.addressCorr,
  subscriberEligible: values.subscriberEligible,
  passBookIssued: values.passBookIssued,
  passBookDate: values.passBookDate || null,
  chitAgreementReceived: values.chitAgreementReceived,
  chitAgreementDate: values.chitAgreementDate || null,
  intimationCardSend: values.intimationCardSend,
  intimationCardMode: values.intimationCardMode,
  nomineeName: values.nomineeName.trim() || undefined,
  nomineeAge: values.nomineeAge.trim() || undefined,
  nomineeRelation: values.nomineeRelation.trim() || undefined,
  nomineeFillSubscriberAddress: values.nomineeFillSubscriberAddress,
  nomineeDoorNo: values.nomineeDoorNo.trim() || undefined,
  nomineeStreet: values.nomineeStreet.trim() || undefined,
  nomineeAddress: values.nomineeAddress.trim() || undefined,
  nomineeCity: values.nomineeCity.trim() || undefined,
  nomineeDistrict: values.nomineeDistrict.trim() || undefined,
  nomineeState: values.nomineeState.trim() || undefined,
  nomineeCountry: values.nomineeCountry.trim() || undefined,
  nomineePin: values.nomineePin.trim() || undefined,
  nomineePhone: values.nomineePhone.trim() || undefined,
});

/*
 * This function is used to define the buildEnrollmentFormData type.
*/
export const buildEnrollmentFormData = (values: EnrollmentFormValues) => {
  const agentId =
    values.collectionAgentId.trim() || values.businessAgentId.trim() || values.agentId;
  const payload: GroupSubscriberFormValues = {
    ...values,
    agentId,
    remarks: encodeEnrollMeta(enrollmentValuesToMeta(values), values.remarks),
  };
  return buildGroupSubscriberFormData(payload);
};

/*
 * This function is used to define the paymentModeFromRecord type.
*/
export const paymentModeFromRecord = (record: GroupSubscriberRecord): PaymentMode =>
  parseEnrollMeta(record.remarks).paymentMode ?? 'Monthly';

/*
 * This function is used to define the buildGroupSubscriberFormData type.
*/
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
  } else if (values.removeDocument) {
    formData.append('removeDocument', 'true');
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

/*
 * This function is used to define the GroupSubscriberListParams type.
*/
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

/*
 * This function is used to define the StatementInstallment type.
*/
export type StatementInstallment = {
  installmentNo: number;
  dueDate: string | null;
  auctionDate: string | null;
  prizedTicket: string | null;
  prizedSubscriber: string | null;
  bidAmount: number;
  prizeAmount: number;
  companyCommission: number;
  dividendPayable: number;
  dividend: number;
  netPayable: number;
  demand: number;
  collected: number;
  balance: number;
  status: 'Auctioned' | 'Due' | 'Upcoming';
};

/*
 * This function is used to define the StatementSubscriber type.
*/
export type StatementSubscriber = {
  groupMemberId: number;
  ticketNumber: string | null;
  memberCode: string | null;
  memberName: string;
  mobileNumber: string | null;
  memberStatus: string | null;
  subscriptionAmount: number;
  demand: number;
  dividendEarned: number;
  paid: number;
  balance: number;
  receiptCount: number;
  lastReceiptDate: string | null;
  prized: boolean;
  prizedAuctionNo: number | null;
  prizeAmount: number | null;
};

/*
 * This function is used to define the StatementReceipt type.
*/
export type StatementReceipt = {
  receiptId: number;
  receiptNumber: string;
  receiptDate: string | null;
  ticketNumber: string | null;
  subscriberName: string;
  paymentMode: string | null;
  receiptAmount: number;
  subscriptionAmount: number;
  charges: number;
  discount: number;
  installmentFrom: number | null;
  installmentTo: number | null;
};

/*
 * This function is used to define the GroupAccountStatement type.
*/
export type GroupAccountStatement = {
  group: {
    groupId: number;
    groupCode: string | null;
    groupName: string | null;
    branchName: string | null;
    groupStatus: string | null;
    startDate: string | null;
    chitValue: number;
    monthlySubscription: number;
    duration: number;
    totalTickets: number;
    enrolled: number;
    commissionPercentage: number;
  };
  summary: {
    installmentsDue: number;
    auctionsHeld: number;
    prizedCount: number;
    nonPrizedCount: number;
    totalDemand: number;
    totalCollected: number;
    unallocatedCollection: number;
    outstanding: number;
    totalBidAmount: number;
    totalPrizeAmount: number;
    totalCommission: number;
    totalDividend: number;
    receiptCount: number;
  };
  installments: StatementInstallment[];
  subscribers: StatementSubscriber[];
  receipts: StatementReceipt[];
};

export const groupSubscriberApi = {
  groupSummary: (groupId: number) =>
    api
      .get(`/group-subscribers/lookups/group-summary/${groupId}`)
      .then((response) => unwrapApiData<GroupSummary>(response.data)),

  accountStatement: (groupId: number) =>
    api
      .get(`/group-subscribers/lookups/account-statement/${groupId}`)
      .then((response) => unwrapApiData<GroupAccountStatement>(response.data)),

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
