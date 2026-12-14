/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the support service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'] as const;

/*
 * This function is used to define the TicketStatus type.
*/
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/*
 * This function is used to define the Ticket type.
*/
export type Ticket = {
  ticketID: number;
  ticketNo: string;
  subject: string;
  category: string;
  priority: string;
  status: TicketStatus;
  description: string;
  raisedBy: number;
  raisedByName: string | null;
  raisedByCode: string | null;
  assignedTo: number | null;
  assignedToName: string | null;
  createdOn: string | null;
  updatedOn: string | null;
  resolvedOn: string | null;
  replyCount: number;
};

/*
 * This function is used to define the TicketAttachment type.
*/
export type TicketAttachment = {
  attachmentID: number;
  fileName: string;
  filePath: string;
  fileSize: number;
};

/*
 * This function is used to define the TicketReply type.
*/
export type TicketReply = {
  replyID: number;
  userID: number;
  fullName: string | null;
  role: string | null;
  message: string;
  isInternal: boolean;
  isSystem: boolean;
  createdOn: string | null;
  attachments: TicketAttachment[];
};

/*
 * This function is used to define the TicketDetail type.
*/
export type TicketDetail = Ticket & { attachments: TicketAttachment[]; replies: TicketReply[] };

/*
 * This function is used to define the TicketList type.
*/
export type TicketList = {
  page: number;
  pageSize: number;
  total: number;
  allTotal: number;
  counts: Record<TicketStatus, number>;
  data: Ticket[];
};

/*
 * This function is used to define the SupportLookups type.
*/
export type SupportLookups = {
  categories: string[];
  priorities: string[];
  statuses: string[];
  isStaff: boolean;
  staff: Array<{ userID: number; fullName: string }>;
};

/*
 * This function is used to define the NewTicketPayload type.
*/
export type NewTicketPayload = { subject: string; category: string; priority: string; description: string };

/*
 * This function is used to define the clean type.
*/
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

/*
 * This function is used to define the toFormData type.
*/
const toFormData = (fields: Record<string, string>, images: File[]) => {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  for (const image of images) body.append('images', image);
  return body;
};

export const supportApi = {
  lookups: () => api.get('/support/lookups').then((r) => unwrapApiData<SupportLookups>(r.data)),
  tickets: (params: Record<string, string | number | undefined>) =>
    api.get('/support/tickets', { params: clean(params) }).then((r) => unwrapApiData<TicketList>(r.data)),
  ticket: (id: number) => api.get(`/support/tickets/${id}`).then((r) => unwrapApiData<TicketDetail>(r.data)),
  create: (payload: NewTicketPayload, images: File[] = []) =>
    api
      .post('/support/tickets', toFormData({ ...payload }, images), MULTIPART)
      .then((r) => unwrapApiData<{ ticketID: number; ticketNo: string }>(r.data)),
  reply: (id: number, message: string, isInternal = false, images: File[] = []) =>
    api
      .post(`/support/tickets/${id}/replies`, toFormData({ message, isInternal: String(isInternal) }, images), MULTIPART)
      .then((r) => unwrapApiData(r.data)),
  update: (id: number, payload: { status?: string; priority?: string; assignedTo?: number | null }) =>
    api.patch(`/support/tickets/${id}`, payload).then((r) => unwrapApiData(r.data)),
};
