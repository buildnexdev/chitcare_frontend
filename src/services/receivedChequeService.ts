/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the received cheque service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the ReceivedChequeLine type.
*/
export type ReceivedChequeLine = {
  receiptId: number;
  receiptDate: string | null;
  receiptNo: string | null;
  chitRef: string | null;
  subscription: number;
  others: number;
  totalAmount: number;
};

/*
 * This function is used to define the ReceivedChequeLookup type.
*/
export type ReceivedChequeLookup = {
  branchId: number;
  branchName: string | null;
  chequeNumber: string;
  chequeDate: string | null;
  chequeBank: string | null;
  chequePlace: string | null;
  status: string;
  statusDate: string | null;
  depositedDate: string | null;
  bankCharges: number;
  prevStatus: string | null;
  amount: number;
  lines: ReceivedChequeLine[];
};

/*
 * This function is used to define the ReceivedChequeListItem type.
*/
export type ReceivedChequeListItem = {
  branchId: number;
  branchName: string | null;
  chequeNumber: string;
  chequeDate: string | null;
  chequeBank: string | null;
  chequePlace: string | null;
  status: string;
  statusDate: string | null;
  depositedDate: string | null;
  bankCharges: number;
  amount: number;
  receiptCount: number;
};

export const CHEQUE_STATUSES = [
  'Pending',
  'Deposited',
  'Honored',
  'Returned',
  'Stopped',
  'Cancelled',
] as const;

export const receivedChequeApi = {
  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/received-cheques', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: ReceivedChequeListItem[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  lookup: (branchId: number, chequeNumber: string) =>
    api
      .get('/received-cheques/lookup', { params: { branchId, chequeNumber } })
      .then((response) => unwrapApiData<ReceivedChequeLookup>(response.data)),

  update: (payload: {
    branchId: number;
    chequeNumber: string;
    status: string;
    statusDate?: string;
    bankCharges?: number;
  }) =>
    api
      .patch('/received-cheques/update', payload)
      .then(
        (response) =>
          unwrapApiData<{
            branchId: number;
            chequeNumber: string;
            status: string;
            updated: number;
          }>(response.data)
      ),

  setPrev: (payload: { branchId: number; chequeNumber: string }) =>
    api
      .patch('/received-cheques/set-prev', payload)
      .then(
        (response) =>
          unwrapApiData<{
            branchId: number;
            chequeNumber: string;
            status: string;
            updated: number;
          }>(response.data)
      ),
};
