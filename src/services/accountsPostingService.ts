/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the accounts posting service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccountsPostingRecord type.
*/
export type AccountsPostingRecord = {
  postingId: number;
  postingName: string;
  transactionType: string;
  debitAccountId: number;
  debitAccountName: string | null;
  debitAccountCode: string | null;
  creditAccountId: number;
  creditAccountName: string | null;
  creditAccountCode: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  chitGroupId: number | null;
  chitGroupName: string | null;
  effectiveFrom: string | null;
  status: 'Active' | 'Inactive';
  remarks: string | null;
};

/*
 * This function is used to define the AccountsPostingFormValues type.
*/
export type AccountsPostingFormValues = {
  postingName: string;
  transactionType: string;
  debitAccountId: string;
  creditAccountId: string;
  branchId: string;
  chitGroupId: string;
  effectiveFrom: string;
  status: 'Active' | 'Inactive';
  remarks: string;
};

/*
 * This function is used to define the AccountsPostingLookups type.
*/
export type AccountsPostingLookups = {
  transactionTypes: string[];
  accounts: Array<{ accountId: number; accountCode: string; accountName: string }>;
  branches: Array<{ branchId: number; branchCode: string; branchName: string }>;
  chitGroups: Array<{
    chitGroupId: number;
    groupCode: string;
    groupName: string;
    branchId: number | null;
  }>;
};

/*
 * This function is used to define the emptyAccountsPostingForm type.
*/
export const emptyAccountsPostingForm = (): AccountsPostingFormValues => ({
  postingName: '',
  transactionType: 'Subscriber Collection',
  debitAccountId: '',
  creditAccountId: '',
  branchId: '',
  chitGroupId: '',
  effectiveFrom: '',
  status: 'Active',
  remarks: '',
});

export const accountsPostingApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/accounts-posting', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: AccountsPostingRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  lookups: () =>
    api
      .get('/accounts-posting/lookups')
      .then((response) => unwrapApiData<AccountsPostingLookups>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/accounts-posting', payload)
      .then((response) => unwrapApiData<{ postingId: number }>(response.data)),

  update: (postingId: number, payload: Record<string, unknown>) =>
    api
      .put(`/accounts-posting/${postingId}`, payload)
      .then((response) => unwrapApiData<{ postingId: number }>(response.data)),

  deactivate: (postingId: number) =>
    api
      .patch(`/accounts-posting/${postingId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ postingId: number; status: string }>(response.data)
      ),

  monthlyPost: (payload: {
    branchId: number;
    month: number;
    year: number;
    postingType: 'Auction' | 'PettyCash';
  }) =>
    api
      .post('/accounts-posting/monthly', payload)
      .then((response) => unwrapApiData(response.data)),
};
