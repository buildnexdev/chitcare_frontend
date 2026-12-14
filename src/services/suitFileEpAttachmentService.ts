/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep attachment service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the JdrChecklistItem type.
*/
export type JdrChecklistItem = { id: number; name: string; selected: boolean };

/*
 * This function is used to define the SuitFileEpAttachmentPreview type.
*/
export type SuitFileEpAttachmentPreview = {
  suitFileId: number | null;
  suitFileNo: string | null;
  epNo: string;
  epDate: string | null;
  epClaimAmount: number;
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  jdrs: JdrChecklistItem[];
};

/*
 * This function is used to define the SuitFileEpAttachmentRecord type.
*/
export type SuitFileEpAttachmentRecord = {
  attachmentId: number;
  branchId: number;
  branchName: string | null;
  suitFileId: number | null;
  suitFileNo: string | null;
  epNo: string | null;
  epAttachDate: string | null;
  attachType: string | null;
  jdrs: JdrChecklistItem[];
  subscriberName: string | null;
  memberAddress: string | null;
  chitReference: string | null;
  sfDate: string | null;
  sfAmount: number;
  epDate: string | null;
  epClaimAmount: number;
  status: string;
};

/*
 * This function is used to define the SuitFileEpAttachmentFormValues type.
*/
export type SuitFileEpAttachmentFormValues = {
  branchId: string;
  suitFileNo: string;
  suitFileId: string;
  epNo: string;
  epAttachDate: string;
  attachType: string;
  jdrs: JdrChecklistItem[];
  subscriberName: string;
  memberAddress: string;
  chitReference: string;
  sfDate: string;
  sfAmount: string;
  epDate: string;
  epClaimAmount: string;
};

export const ATTACH_TYPE_OPTIONS = [
  'Small Cause',
  'Regular',
  'Execution',
  'Miscellaneous',
] as const;

/*
 * This function is used to define the emptySuitFileEpAttachmentForm type.
*/
export const emptySuitFileEpAttachmentForm = (): SuitFileEpAttachmentFormValues => ({
  branchId: '',
  suitFileNo: '',
  suitFileId: '',
  epNo: '',
  epAttachDate: new Date().toISOString().slice(0, 10),
  attachType: 'Small Cause',
  jdrs: [],
  subscriberName: '',
  memberAddress: '',
  chitReference: '',
  sfDate: '',
  sfAmount: '',
  epDate: '',
  epClaimAmount: '',
});

/*
 * This function is used to define the recordToSuitFileEpAttachmentForm type.
*/
export const recordToSuitFileEpAttachmentForm = (
  record: SuitFileEpAttachmentRecord
): SuitFileEpAttachmentFormValues => ({
  branchId: String(record.branchId || ''),
  suitFileNo: record.suitFileNo ?? '',
  suitFileId: record.suitFileId != null ? String(record.suitFileId) : '',
  epNo: record.epNo ?? '',
  epAttachDate: record.epAttachDate ? String(record.epAttachDate).slice(0, 10) : '',
  attachType: record.attachType ?? 'Small Cause',
  jdrs: record.jdrs ?? [],
  subscriberName: record.subscriberName ?? '',
  memberAddress: record.memberAddress ?? '',
  chitReference: record.chitReference ?? '',
  sfDate: record.sfDate ? String(record.sfDate).slice(0, 10) : '',
  sfAmount: String(record.sfAmount ?? ''),
  epDate: record.epDate ? String(record.epDate).slice(0, 10) : '',
  epClaimAmount: String(record.epClaimAmount ?? ''),
});

/*
 * This function is used to define the buildSuitFileEpAttachmentPayload type.
*/
export const buildSuitFileEpAttachmentPayload = (values: SuitFileEpAttachmentFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  suitFileId: values.suitFileId ? Number(values.suitFileId) : null,
  suitFileNo: values.suitFileNo.trim() || null,
  epNo: values.epNo.trim() || null,
  epAttachDate: values.epAttachDate || null,
  attachType: values.attachType.trim() || null,
  jdrs: values.jdrs,
  subscriberName: values.subscriberName.trim() || null,
  memberAddress: values.memberAddress.trim() || null,
  chitReference: values.chitReference.trim() || null,
  sfDate: values.sfDate || null,
  sfAmount: Number(values.sfAmount || 0),
  epDate: values.epDate || null,
  epClaimAmount: Number(values.epClaimAmount || 0),
});

export const suitFileEpAttachmentApi = {
  preview: (branchId: number, epNo: string, suitFileNo?: string) =>
    api
      .get('/suit-file-ep-attachments/preview', {
        params: { branchId, epNo, suitFileNo: suitFileNo || undefined },
      })
      .then((r) => unwrapApiData<SuitFileEpAttachmentPreview>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/suit-file-ep-attachments', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: SuitFileEpAttachmentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/suit-file-ep-attachments/${id}`)
      .then((r) => unwrapApiData<SuitFileEpAttachmentRecord>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/suit-file-ep-attachments', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/suit-file-ep-attachments/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/suit-file-ep-attachments/${id}`).then((r) => unwrapApiData(r.data)),
};