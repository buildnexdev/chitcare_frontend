/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the branch settings service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the BranchSettingsStatus type.
*/
export type BranchSettingsStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the BranchSettingsRecord type.
*/
export type BranchSettingsRecord = {
  settingId: number | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  financialYearId: number | null;
  financialYearName: string | null;
  financialYearCode: string | null;
  dateFormat: string | null;
  currency: string | null;
  timezone: string | null;
  defaultCashAccountId: number | null;
  defaultCashAccountName: string | null;
  defaultBankAccountId: number | null;
  defaultBankAccountName: string | null;
  voucherPrefix: string | null;
  receiptPrefix: string | null;
  invoicePrefix: string | null;
  collectionMode: string | null;
  collectionAccountId: number | null;
  collectionAccountName: string | null;
  allowBackdatedEntries: boolean;
  backdateLimitDays: number | null;
  defaultAuctionMode: string | null;
  defaultAuctionDay: string | null;
  status: BranchSettingsStatus;
  hasSettings: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  createdBy?: number | null;
};

/*
 * This function is used to define the FinancialYearOption type.
*/
export type FinancialYearOption = {
  financialYearId: number;
  yearCode: string;
  yearName: string;
  status: string;
};

/*
 * This function is used to define the AccountOption type.
*/
export type AccountOption = {
  accountId: number;
  accountCode: string;
  accountName: string;
  accountType: string;
  branchId: number | null;
  status: string;
};

/*
 * This function is used to define the BranchSettingsFormValues type.
*/
export type BranchSettingsFormValues = {
  financialYearId: string;
  dateFormat: string;
  currency: string;
  timezone: string;
  defaultCashAccountId: string;
  defaultBankAccountId: string;
  voucherPrefix: string;
  receiptPrefix: string;
  invoicePrefix: string;
  collectionMode: string;
  collectionAccountId: string;
  allowBackdatedEntries: boolean;
  backdateLimitDays: string;
  defaultAuctionMode: string;
  defaultAuctionDay: string;
  status: BranchSettingsStatus;
};

/*
 * This function is used to define the emptyBranchSettingsForm type.
*/
export const emptyBranchSettingsForm = (): BranchSettingsFormValues => ({
  financialYearId: '',
  dateFormat: 'DD/MM/YYYY',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
  defaultCashAccountId: '',
  defaultBankAccountId: '',
  voucherPrefix: 'VCH',
  receiptPrefix: 'RCP',
  invoicePrefix: 'INV',
  collectionMode: 'Cash',
  collectionAccountId: '',
  allowBackdatedEntries: false,
  backdateLimitDays: '',
  defaultAuctionMode: '',
  defaultAuctionDay: '',
  status: 'Active',
});

export const branchSettingsApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api
      .get('/branch-settings', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: BranchSettingsRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  lookups: () =>
    api.get('/branch-settings/lookups').then(
      (response) =>
        unwrapApiData<{
          financialYears: FinancialYearOption[];
          accounts: AccountOption[];
        }>(response.data)
    ),

  get: (branchId: number) =>
    api
      .get(`/branch-settings/${branchId}`)
      .then((response) => unwrapApiData<BranchSettingsRecord>(response.data)),

  save: (branchId: number, payload: Record<string, unknown>) =>
    api
      .put(`/branch-settings/${branchId}`, payload)
      .then((response) => unwrapApiData<{ branchId: number }>(response.data)),
};
