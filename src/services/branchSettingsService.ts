import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type BranchSettingsStatus = 'Active' | 'Inactive';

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

export type FinancialYearOption = {
  financialYearId: number;
  yearCode: string;
  yearName: string;
  status: string;
};

export type AccountOption = {
  accountId: number;
  accountCode: string;
  accountName: string;
  accountType: string;
  branchId: number | null;
  status: string;
};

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
