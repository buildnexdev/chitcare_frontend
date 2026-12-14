/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit pledge service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ChitPledgeLine type.
*/
export type ChitPledgeLine = {
  id?: number;
  pledgeDate: string | null;
  holderName: string;
  holderGroupId: number | null;
  holderGroupCode?: string | null;
  holderTicket: string | null;
  detail: string | null;
  pledgeValue: number | null;
  pledgeType: string;
  sortOrder?: number;
};

/*
 * This function is used to define the ChitPledgeRecord type.
*/
export type ChitPledgeRecord = {
  pledgeId: number;
  branchId: number;
  branchName: string | null;
  groupId: number | null;
  groupCode: string | null;
  groupName: string | null;
  ticketNumber: string | null;
  subscriberName: string;
  pledgeDate: string | null;
  pledgeType: string;
  status: string;
  lineCount: number;
  lines: ChitPledgeLine[];
};

/*
 * This function is used to define the ChitPledgeFormValues type.
*/
export type ChitPledgeFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  subscriberName: string;
  pledgeDate: string;
  pledgeType: string;
  holderSubscriberName: string;
  holderGroupId: string;
  holderGroupCode: string;
  holderTicket: string;
  lineDetail: string;
  linePledgeValue: string;
  lines: ChitPledgeLine[];
};

/*
 * This function is used to define the emptyChitPledgeForm type.
*/
export const emptyChitPledgeForm = (): ChitPledgeFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  subscriberName: '',
  pledgeDate: new Date().toISOString().slice(0, 10),
  pledgeType: 'Chit',
  holderSubscriberName: '',
  holderGroupId: '',
  holderGroupCode: '',
  holderTicket: '',
  lineDetail: '',
  linePledgeValue: '',
  lines: [],
});

/*
 * This function is used to define the recordToChitPledgeForm type.
*/
export const recordToChitPledgeForm = (record: ChitPledgeRecord): ChitPledgeFormValues => ({
  branchId: String(record.branchId || ''),
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  subscriberName: record.subscriberName ?? '',
  pledgeDate: record.pledgeDate ? String(record.pledgeDate).slice(0, 10) : '',
  pledgeType: record.pledgeType || 'Chit',
  holderSubscriberName: '',
  holderGroupId: '',
  holderGroupCode: '',
  holderTicket: '',
  lineDetail: '',
  linePledgeValue: '',
  lines: (record.lines ?? []).map((row) => ({
    id: row.id,
    pledgeDate: row.pledgeDate,
    holderName: row.holderName,
    holderGroupId: row.holderGroupId,
    holderGroupCode: row.holderGroupCode,
    holderTicket: row.holderTicket,
    detail: row.detail,
    pledgeValue: row.pledgeValue,
    pledgeType: row.pledgeType || 'Chit',
    sortOrder: row.sortOrder,
  })),
});

/*
 * This function is used to define the buildChitPledgePayload type.
*/
export const buildChitPledgePayload = (values: ChitPledgeFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  subscriberName: values.subscriberName.trim() || null,
  pledgeDate: values.pledgeDate || null,
  pledgeType: values.pledgeType || 'Chit',
  lines: values.lines.map((row, index) => ({
    pledgeDate: row.pledgeDate || values.pledgeDate || null,
    holderName: row.holderName,
    holderGroupId: row.holderGroupId,
    holderTicket: row.holderTicket,
    detail: row.detail,
    pledgeValue: row.pledgeValue,
    pledgeType: row.pledgeType || values.pledgeType || 'Chit',
    sortOrder: row.sortOrder ?? index + 1,
  })),
});

export const chitPledgeApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/chit-pledges', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: ChitPledgeRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),
  get: (id: number) =>
    api.get(`/chit-pledges/${id}`).then((r) => unwrapApiData<ChitPledgeRecord>(r.data)),
  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/chit-pledges/preview', { params: { branchId, groupId, ticketNumber } })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  previewHolder: (params: { groupId?: number; groupCode?: string; ticketNumber: string }) =>
    api
      .get('/chit-pledges/preview-holder', { params })
      .then((r) => unwrapApiData<Record<string, unknown>>(r.data)),
  create: (payload: Record<string, unknown>) =>
    api
      .post('/chit-pledges', payload)
      .then((r) => unwrapApiData<ChitPledgeRecord>(r.data)),
  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/chit-pledges/${id}`, payload).then((r) => unwrapApiData<ChitPledgeRecord>(r.data)),
  remove: (id: number) =>
    api.delete(`/chit-pledges/${id}`).then((r) => unwrapApiData<{ pledgeId: number }>(r.data)),
};