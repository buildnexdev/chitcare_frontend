/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the surety form issue service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the SuretyGuarantorLine type.
*/
export type SuretyGuarantorLine = {
  id?: number;
  guarantorId: number | null;
  guarantorName: string;
  verifiedDate: string | null;
  sortOrder?: number;
};

/*
 * This function is used to define the SuretyFormIssueRecord type.
*/
export type SuretyFormIssueRecord = {
  issueId: number;
  branchId: number;
  branchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  ticketNumber: string | null;
  prizedSubscriber: string;
  issueDate: string | null;
  status: string;
  guarantorCount: number;
  guarantors: SuretyGuarantorLine[];
};

/*
 * This function is used to define the SuretyFormIssueFormValues type.
*/
export type SuretyFormIssueFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  prizedSubscriber: string;
  issueDate: string;
  guarantorId: string;
  guarantorName: string;
  verifiedDate: string;
  guarantors: SuretyGuarantorLine[];
};

/*
 * This function is used to define the emptySuretyFormIssueForm type.
*/
export const emptySuretyFormIssueForm = (): SuretyFormIssueFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  prizedSubscriber: '',
  issueDate: new Date().toISOString().slice(0, 10),
  guarantorId: '',
  guarantorName: '',
  verifiedDate: '',
  guarantors: [],
});

/*
 * This function is used to define the recordToSuretyFormIssueForm type.
*/
export const recordToSuretyFormIssueForm = (
  record: SuretyFormIssueRecord
): SuretyFormIssueFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  prizedSubscriber: record.prizedSubscriber ?? '',
  issueDate: record.issueDate ? String(record.issueDate).slice(0, 10) : '',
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
 * This function is used to define the buildSuretyFormIssuePayload type.
*/
export const buildSuretyFormIssuePayload = (values: SuretyFormIssueFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  prizedSubscriber: values.prizedSubscriber.trim() || null,
  issueDate: values.issueDate || null,
  guarantors: values.guarantors.map((row, index) => ({
    guarantorId: row.guarantorId,
    guarantorName: row.guarantorName,
    verifiedDate: row.verifiedDate,
    sortOrder: row.sortOrder ?? index + 1,
  })),
});

export const suretyFormIssueApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/surety-form-issues', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: SuretyFormIssueRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api
      .get(`/surety-form-issues/${id}`)
      .then((r) => unwrapApiData<SuretyFormIssueRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/surety-form-issues/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/surety-form-issues', payload)
      .then((r) => unwrapApiData<SuretyFormIssueRecord>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api
      .put(`/surety-form-issues/${id}`, payload)
      .then((r) => unwrapApiData<SuretyFormIssueRecord>(r.data)),
  remove: (id: number) =>
    api.delete(`/surety-form-issues/${id}`).then((r) => unwrapApiData<{ issueId: number }>(r.data)),
};