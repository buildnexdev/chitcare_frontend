/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group commencement service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const COMMENCEMENT_STATUSES = ['Draft', 'Pending', 'Approved', 'Commenced'] as const;

/*
 * This function is used to define the CommencementStatus type.
*/
export type CommencementStatus = (typeof COMMENCEMENT_STATUSES)[number];

export const AUCTION_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/*
 * This function is used to define the GroupCommencementHistoryItem type.
*/
export type GroupCommencementHistoryItem = {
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
 * This function is used to define the GroupCommencementDocument type.
*/
export type GroupCommencementDocument = {
  docId: number;
  commencementId: number;
  fileName: string;
  filePath: string;
  uploadedBy: number | null;
  uploadedAt: string;
};

/*
 * This function is used to define the GroupCommencementVerification type.
*/
export type GroupCommencementVerification = {
  verificationId: number | null;
  psoVerified: boolean;
  fdrVerified: boolean;
  subscriberEnrollmentVerified: boolean;
  requiredDocumentsVerified: boolean;
  verificationRemarks: string | null;
  verifiedBy: number | null;
  verifiedByName: string | null;
  verificationDate: string | null;
};

/*
 * This function is used to define the GroupSnapshot type.
*/
export type GroupSnapshot = {
  groupId: number;
  groupCode: string;
  groupName: string;
  groupStatus: string;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  chitValue: number | null;
  totalMembers: number;
  enrolledMembersCount: number;
  groupDurationMonths: number | null;
  groupManagerId: number | null;
  assignedAgentId: number | null;
  auctionDay: string | null;
  auctionTime: string | null;
  commencementVenue: string | null;
  psoId: number | null;
  psoNumber: string | null;
  psoStatus: string | null;
  fdrId: number | null;
  fdrNumber: string | null;
  fdrStatus: string | null;
  fdrVerificationStatus: string | null;
};

/*
 * This function is used to define the GroupCommencementRecord type.
*/
export type GroupCommencementRecord = {
  commencementId: number;
  commencementCode: string;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  psoId: number | null;
  psoNumber: string | null;
  fdrId: number | null;
  fdrNumber: string | null;
  commencementDate: string | null;
  firstAuctionDate: string | null;
  auctionDay: string | null;
  auctionTime: string | null;
  commencementVenue: string | null;
  firstInstallmentDueDate: string | null;
  collectionStartDate: string | null;
  groupManagerId: number | null;
  groupManagerName: string | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  commencementRemarks: string | null;
  documentFileName: string | null;
  documentFilePath: string | null;
  status: CommencementStatus;
  enrolledMembersCount: number;
  chitValue: number | null;
  totalMembers: number | null;
  groupDurationMonths: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  verification: GroupCommencementVerification;
  groupSnapshot?: GroupSnapshot;
  documents?: GroupCommencementDocument[];
  history?: GroupCommencementHistoryItem[];
};

/*
 * This function is used to define the GroupCommencementFormValues type.
*/
export type GroupCommencementFormValues = {
  commencementCode: string;
  groupId: string;
  branchId: string;
  groupCode: string;
  branchName: string;
  chitValue: string;
  totalMembers: string;
  groupDurationMonths: string;
  psoId: string;
  psoNumber: string;
  fdrId: string;
  fdrNumber: string;
  commencementDate: string;
  firstAuctionDate: string;
  auctionDay: string;
  auctionTime: string;
  commencementVenue: string;
  firstInstallmentDueDate: string;
  collectionStartDate: string;
  groupManagerId: string;
  assignedAgentId: string;
  commencementRemarks: string;
  commencementDocument: File | null;
  removeDocument: boolean;
  psoVerified: boolean;
  fdrVerified: boolean;
  subscriberEnrollmentVerified: boolean;
  requiredDocumentsVerified: boolean;
  verificationRemarks: string;
  verifiedBy: string;
  verificationDate: string;
};

/*
 * This function is used to define the sliceDate type.
*/
const sliceDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '';

/*
 * This function is used to define the sliceTime type.
*/
const sliceTime = (value: string | null | undefined) => {
  if (!value) return '';
  const text = String(value);
  return text.length >= 5 ? text.slice(0, 5) : text;
};

/*
 * This function is used to define the emptyGroupCommencementForm type.
*/
export const emptyGroupCommencementForm = (): GroupCommencementFormValues => ({
  commencementCode: '',
  groupId: '',
  branchId: '',
  groupCode: '',
  branchName: '',
  chitValue: '',
  totalMembers: '',
  groupDurationMonths: '',
  psoId: '',
  psoNumber: '',
  fdrId: '',
  fdrNumber: '',
  commencementDate: '',
  firstAuctionDate: '',
  auctionDay: '',
  auctionTime: '',
  commencementVenue: '',
  firstInstallmentDueDate: '',
  collectionStartDate: '',
  groupManagerId: '',
  assignedAgentId: '',
  commencementRemarks: '',
  commencementDocument: null,
  removeDocument: false,
  psoVerified: false,
  fdrVerified: false,
  subscriberEnrollmentVerified: false,
  requiredDocumentsVerified: false,
  verificationRemarks: '',
  verifiedBy: '',
  verificationDate: '',
});

/*
 * This function is used to define the recordToGroupCommencementForm type.
*/
export const recordToGroupCommencementForm = (
  record: GroupCommencementRecord
): GroupCommencementFormValues => ({
  commencementCode: record.commencementCode ?? '',
  groupId: record.groupId ? String(record.groupId) : '',
  branchId: record.branchId ? String(record.branchId) : '',
  groupCode: record.groupCode ?? '',
  branchName: record.branchName ?? '',
  chitValue: record.chitValue != null ? String(record.chitValue) : '',
  totalMembers: record.totalMembers != null ? String(record.totalMembers) : '',
  groupDurationMonths:
    record.groupDurationMonths != null ? String(record.groupDurationMonths) : '',
  psoId: record.psoId ? String(record.psoId) : '',
  psoNumber: record.psoNumber ?? '',
  fdrId: record.fdrId ? String(record.fdrId) : '',
  fdrNumber: record.fdrNumber ?? '',
  commencementDate: sliceDate(record.commencementDate),
  firstAuctionDate: sliceDate(record.firstAuctionDate),
  auctionDay: record.auctionDay ?? '',
  auctionTime: sliceTime(record.auctionTime),
  commencementVenue: record.commencementVenue ?? '',
  firstInstallmentDueDate: sliceDate(record.firstInstallmentDueDate),
  collectionStartDate: sliceDate(record.collectionStartDate),
  groupManagerId: record.groupManagerId ? String(record.groupManagerId) : '',
  assignedAgentId: record.assignedAgentId ? String(record.assignedAgentId) : '',
  commencementRemarks: record.commencementRemarks ?? '',
  commencementDocument: null,
  removeDocument: false,
  psoVerified: Boolean(record.verification?.psoVerified),
  fdrVerified: Boolean(record.verification?.fdrVerified),
  subscriberEnrollmentVerified: Boolean(record.verification?.subscriberEnrollmentVerified),
  requiredDocumentsVerified: Boolean(record.verification?.requiredDocumentsVerified),
  verificationRemarks: record.verification?.verificationRemarks ?? '',
  verifiedBy: record.verification?.verifiedBy
    ? String(record.verification.verifiedBy)
    : '',
  verificationDate: sliceDate(record.verification?.verificationDate),
});

/*
 * This function is used to define the applyGroupSnapshotToForm type.
*/
export const applyGroupSnapshotToForm = async (
  snapshot: GroupSnapshot,
  setFieldValue: (field: string, value: unknown) => unknown
) => {
  await setFieldValue('groupId', String(snapshot.groupId));
  await setFieldValue('branchId', String(snapshot.branchId));
  await setFieldValue('groupCode', snapshot.groupCode ?? '');
  await setFieldValue(
    'branchName',
    snapshot.branchName
      ? `${snapshot.branchName}${snapshot.branchCode ? ` (${snapshot.branchCode})` : ''}`
      : ''
  );
  await setFieldValue(
    'chitValue',
    snapshot.chitValue != null ? String(snapshot.chitValue) : ''
  );
  await setFieldValue('totalMembers', String(snapshot.totalMembers ?? ''));
  await setFieldValue(
    'groupDurationMonths',
    snapshot.groupDurationMonths != null ? String(snapshot.groupDurationMonths) : ''
  );
  await setFieldValue('psoId', snapshot.psoId ? String(snapshot.psoId) : '');
  await setFieldValue('psoNumber', snapshot.psoNumber ?? '');
  await setFieldValue('fdrId', snapshot.fdrId ? String(snapshot.fdrId) : '');
  await setFieldValue('fdrNumber', snapshot.fdrNumber ?? '');
  if (snapshot.auctionDay) await setFieldValue('auctionDay', snapshot.auctionDay);
  if (snapshot.auctionTime) await setFieldValue('auctionTime', sliceTime(snapshot.auctionTime));
  if (snapshot.commencementVenue) {
    await setFieldValue('commencementVenue', snapshot.commencementVenue);
  }
  if (snapshot.groupManagerId) {
    await setFieldValue('groupManagerId', String(snapshot.groupManagerId));
  }
  if (snapshot.assignedAgentId) {
    await setFieldValue('assignedAgentId', String(snapshot.assignedAgentId));
  }
};

/*
 * This function is used to define the buildGroupCommencementFormData type.
*/
export const buildGroupCommencementFormData = (values: GroupCommencementFormValues) => {
  const formData = new FormData();
  formData.append('commencementCode', values.commencementCode.trim());
  formData.append('groupId', values.groupId);
  formData.append('branchId', values.branchId);
  formData.append('psoId', values.psoId);
  formData.append('fdrId', values.fdrId);
  formData.append('commencementDate', values.commencementDate);
  formData.append('firstAuctionDate', values.firstAuctionDate);
  formData.append('auctionDay', values.auctionDay);
  formData.append('auctionTime', values.auctionTime);
  formData.append('commencementVenue', values.commencementVenue.trim());
  formData.append('firstInstallmentDueDate', values.firstInstallmentDueDate);
  formData.append('collectionStartDate', values.collectionStartDate);
  formData.append('groupManagerId', values.groupManagerId);
  formData.append('assignedAgentId', values.assignedAgentId);
  formData.append('commencementRemarks', values.commencementRemarks.trim());
  if (values.commencementDocument) {
    formData.append('commencementDocument', values.commencementDocument);
  } else if (values.removeDocument) {
    formData.append('removeDocument', 'true');
  }
  return formData;
};

/*
 * This function is used to define the buildVerificationPayload type.
*/
export const buildVerificationPayload = (values: GroupCommencementFormValues) => ({
  psoVerified: values.psoVerified,
  fdrVerified: values.fdrVerified,
  subscriberEnrollmentVerified: values.subscriberEnrollmentVerified,
  requiredDocumentsVerified: values.requiredDocumentsVerified,
  verificationRemarks: values.verificationRemarks.trim(),
  verifiedBy: values.verifiedBy || undefined,
  verificationDate: values.verificationDate || undefined,
});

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
 * This function is used to define the GroupCommencementListParams type.
*/
export type GroupCommencementListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  groupId?: number;
  status?: string;
};

export const groupCommencementApi = {
  list: (params: GroupCommencementListParams = {}) =>
    api.get('/group-commencements', { params }).then(
      (response) =>
        unwrapApiData<{
          data: GroupCommencementRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  get: (commencementId: number) =>
    api
      .get(`/group-commencements/${commencementId}`)
      .then((response) => unwrapApiData<GroupCommencementRecord>(response.data)),

  groupSnapshot: (groupId: number) =>
    api
      .get(`/group-commencements/lookups/group-snapshot/${groupId}`)
      .then((response) => unwrapApiData<GroupSnapshot>(response.data)),

  create: (formData: FormData) =>
    api
      .post('/group-commencements', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) =>
        unwrapApiData<{ commencementId: number; commencementCode: string }>(response.data)
      ),

  update: (commencementId: number, formData: FormData) =>
    api
      .put(`/group-commencements/${commencementId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((response) => unwrapApiData<{ commencementId: number }>(response.data)),

  verify: (commencementId: number, payload: ReturnType<typeof buildVerificationPayload>) =>
    api
      .patch(`/group-commencements/${commencementId}/verify`, payload)
      .then((response) =>
        unwrapApiData<{
          commencementId: number;
          status: CommencementStatus;
          verification: GroupCommencementVerification;
        }>(response.data)
      ),

  approve: (commencementId: number, remarks?: string) =>
    api
      .patch(`/group-commencements/${commencementId}/approve`, { remarks })
      .then((response) =>
        unwrapApiData<{ commencementId: number; status: CommencementStatus }>(response.data)
      ),

  commence: (commencementId: number, remarks?: string) =>
    api
      .patch(`/group-commencements/${commencementId}/commence`, { remarks })
      .then((response) =>
        unwrapApiData<{
          commencementId: number;
          status: CommencementStatus;
          groupId: number;
          groupStatus: string;
        }>(response.data)
      ),
};
