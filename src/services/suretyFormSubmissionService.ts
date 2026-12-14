/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form submission service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';
import type { SuretyGuarantorLine } from './suretyFormIssueService';

/*
 * This function is used to define the SuretyFormSubmissionRecord type.
*/
export type SuretyFormSubmissionRecord = {
  submissionId: number;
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

/*
 * This function is used to define the SuretyFormSubmissionFormValues type.
*/
export type SuretyFormSubmissionFormValues = {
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

/*
 * This function is used to define the emptySuretyFormSubmissionForm type.
*/
export const emptySuretyFormSubmissionForm = (): SuretyFormSubmissionFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  prizedSubscriber: '',
  issueDate: '',
  submissionDate: new Date().toISOString().slice(0, 10),
  approvalDate: '',
  guarantorId: '',
  guarantorName: '',
  verifiedDate: '',
  guarantors: [],
});

/*
 * This function is used to define the recordToSuretyFormSubmissionForm type.
*/
export const recordToSuretyFormSubmissionForm = (
  record: SuretyFormSubmissionRecord
): SuretyFormSubmissionFormValues => ({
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

/*
 * This function is used to define the buildSuretyFormSubmissionPayload type.
*/
export const buildSuretyFormSubmissionPayload = (values: SuretyFormSubmissionFormValues) => ({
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

export const suretyFormSubmissionApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/surety-form-submissions', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SuretyFormSubmissionRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api
      .get(`/surety-form-submissions/${id}`)
      .then((r) => unwrapApiData<SuretyFormSubmissionRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/surety-form-submissions/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/surety-form-submissions', payload)
      .then((r) => unwrapApiData<SuretyFormSubmissionRecord>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/surety-form-submissions/${id}`, payload)
      .then((r) => unwrapApiData<SuretyFormSubmissionRecord>(r.data)),
  remove: (id: number) =>
    api
      .delete(`/surety-form-submissions/${id}`)
      .then((r) => unwrapApiData<{ submissionId: number }>(r.data)),
};