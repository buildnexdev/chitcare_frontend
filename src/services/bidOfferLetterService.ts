/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bid offer letter service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the BidOfferLetterRecord type.
*/
export type BidOfferLetterRecord = {
  bidOfferId: number;
  branchId: number;
  branchName: string | null;
  groupId: number;
  groupCode: string | null;
  groupName: string | null;
  groupMemberId: number | null;
  ticketNumber: string | null;
  subscriberName: string;
  receivedDate: string | null;
  bidOfferAmount: number;
  auctionsFrom: number;
  auctionsTo: number;
  participantPresence: 'Prized Bidder' | 'Proxy';
  participantName: string | null;
  remarks: string | null;
  status: 'Active' | 'Cancelled' | string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the BidOfferLetterPreview type.
*/
export type BidOfferLetterPreview = {
  groupMemberId: number;
  groupId: number;
  branchId: number;
  ticketNumber: string | null;
  subscriberName: string;
  groupCode: string | null;
  groupName: string | null;
};

/*
 * This function is used to define the BidOfferLetterFormValues type.
*/
export type BidOfferLetterFormValues = {
  branchId: string;
  groupId: string;
  ticketNumber: string;
  groupMemberId: string;
  subscriberName: string;
  receivedDate: string;
  bidOfferAmount: string;
  auctionsFrom: string;
  auctionsTo: string;
  participantPresence: 'Prized Bidder' | 'Proxy';
  participantName: string;
  remarks: string;
};

/*
 * This function is used to define the emptyBidOfferLetterForm type.
*/
export const emptyBidOfferLetterForm = (): BidOfferLetterFormValues => ({
  branchId: '',
  groupId: '',
  ticketNumber: '',
  groupMemberId: '',
  subscriberName: '',
  receivedDate: new Date().toISOString().slice(0, 10),
  bidOfferAmount: '',
  auctionsFrom: '1',
  auctionsTo: '1',
  participantPresence: 'Prized Bidder',
  participantName: '',
  remarks: '',
});

/*
 * This function is used to define the recordToBidOfferForm type.
*/
export const recordToBidOfferForm = (record: BidOfferLetterRecord): BidOfferLetterFormValues => ({
  branchId: record.branchId ? String(record.branchId) : '',
  groupId: record.groupId ? String(record.groupId) : '',
  ticketNumber: record.ticketNumber ?? '',
  groupMemberId: record.groupMemberId ? String(record.groupMemberId) : '',
  subscriberName: record.subscriberName ?? '',
  receivedDate: record.receivedDate ? String(record.receivedDate).slice(0, 10) : '',
  bidOfferAmount: String(record.bidOfferAmount ?? 0),
  auctionsFrom: String(record.auctionsFrom ?? 1),
  auctionsTo: String(record.auctionsTo ?? 1),
  participantPresence: record.participantPresence ?? 'Prized Bidder',
  participantName: record.participantName ?? '',
  remarks: record.remarks ?? '',
});

/*
 * This function is used to define the buildBidOfferPayload type.
*/
export const buildBidOfferPayload = (values: BidOfferLetterFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  groupId: values.groupId ? Number(values.groupId) : null,
  ticketNumber: values.ticketNumber.trim() || null,
  groupMemberId: values.groupMemberId ? Number(values.groupMemberId) : null,
  subscriberName: values.subscriberName.trim() || null,
  receivedDate: values.receivedDate || null,
  bidOfferAmount: Number(values.bidOfferAmount || 0),
  auctionsFrom: Number(values.auctionsFrom || 1),
  auctionsTo: Number(values.auctionsTo || 1),
  participantPresence: values.participantPresence,
  participantName:
    values.participantPresence === 'Proxy' ? values.participantName.trim() || null : null,
  remarks: values.remarks.trim() || null,
});

export const bidOfferLetterApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/bid-offer-letters', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: BidOfferLetterRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (bidOfferId: number) =>
    api
      .get(`/bid-offer-letters/${bidOfferId}`)
      .then((response) => unwrapApiData<BidOfferLetterRecord>(response.data)),

  preview: (branchId: number, groupId: number, ticketNumber: string) =>
    api
      .get('/bid-offer-letters/preview', {
        params: { branchId, groupId, ticketNumber },
      })
      .then((response) => unwrapApiData<BidOfferLetterPreview>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/bid-offer-letters', payload)
      .then((response) => unwrapApiData<{ bidOfferId: number }>(response.data)),

  update: (bidOfferId: number, payload: Record<string, unknown>) =>
    api
      .put(`/bid-offer-letters/${bidOfferId}`, payload)
      .then((response) => unwrapApiData<{ bidOfferId: number }>(response.data)),

  cancel: (bidOfferId: number) =>
    api
      .patch(`/bid-offer-letters/${bidOfferId}/cancel`)
      .then((response) => unwrapApiData<{ bidOfferId: number; status: string }>(response.data)),
};