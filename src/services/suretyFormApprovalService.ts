import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import type { SuretyGuarantorLine } from './suretyFormIssueService';

export type SuretyFormApprovalRecord = {
  approvalId: number;
  branchId: number;
  branchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  ticketNumber: string | null;
  prizedSubscriber: string;
  issueDate: string | null;
  submissionDate: string | null;
  approvalDate: string | null;
  status: string;
  guarantorCount: number;
  guarantors: SuretyGuarantorLine[];
};

export type SuretyFormApprovalFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  prizedSubscriber: string;
  issueDate: string;
  submissionDate: string;
  approvalDate: string;
  guarantorId: string;
  guarantorName: string;
  verifiedDate: string;
  guarantors: SuretyGuarantorLine[];
};

export const emptySuretyFormApprovalForm = (): SuretyFormApprovalFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  prizedSubscriber: '',
  issueDate: '',
  submissionDate: '',
  approvalDate: new Date().toISOString().slice(0, 10),
  guarantorId: '',
  guarantorName: '',
  verifiedDate: '',
  guarantors: [],
});

export const recordToSuretyFormApprovalForm = (
  record: SuretyFormApprovalRecord
): SuretyFormApprovalFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  prizedSubscriber: record.prizedSubscriber ?? '',
  issueDate: record.issueDate ? String(record.issueDate).slice(0, 10) : '',
  submissionDate: record.submissionDate ? String(record.submissionDate).slice(0, 10) : '',
  approvalDate: record.approvalDate ? String(record.approvalDate).slice(0, 10) : '',
  guarantorId: '',
  guarantorName: '',
  verifiedDate: '',
  guarantors: (record.guarantors ?? []).map((row) => ({
    id: row.id,
    guarantorId: row.guarantorId,
    guarantorName: row.guarantorName,
    verifiedDate: row.verifiedDate,
    sortOrder: row.sortOrder,
  })),
});

export const buildSuretyFormApprovalPayload = (values: SuretyFormApprovalFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  prizedSubscriber: values.prizedSubscriber.trim() || null,
  issueDate: values.issueDate || null,
  submissionDate: values.submissionDate || null,
  approvalDate: values.approvalDate || null,
  guarantors: values.guarantors.map((row, index) => ({
    guarantorId: row.guarantorId,
    guarantorName: row.guarantorName,
    verifiedDate: row.verifiedDate,
    sortOrder: row.sortOrder ?? index + 1,
  })),
});

export const suretyFormApprovalApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/surety-form-approvals', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SuretyFormApprovalRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api
      .get(`/surety-form-approvals/${id}`)
      .then((r) => unwrapApiData<SuretyFormApprovalRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/surety-form-approvals/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/surety-form-approvals', payload)
      .then((r) => unwrapApiData<SuretyFormApprovalRecord>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/surety-form-approvals/${id}`, payload)
      .then((r) => unwrapApiData<SuretyFormApprovalRecord>(r.data)),
  remove: (id: number) =>
    api
      .delete(`/surety-form-approvals/${id}`)
      .then((r) => unwrapApiData<{ approvalId: number }>(r.data)),
};