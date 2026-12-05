import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AccountListRecord = {
  accountId: number;
  accountCode: string;
  accountName: string;
  shortName: string | null;
  accountGroupId: number | null;
  accountGroupName: string | null;
  accountType: string;
  accountNature: string;
  branchId: number | null;
  branchName: string | null;
  openingBalance: number;
  openingBalanceType: string;
  currentBalance: number;
  reconciliationRequired: boolean;
  status: string;
  isSystemAccount: boolean;
  isBankAccount: boolean;
};

export type AccountDetail = AccountListRecord & {
  parentAccountId: number | null;
  parentAccountName: string | null;
  description: string | null;
  allowTransactions: boolean;
  allowDirectPosting: boolean;
  costCenterRequired: boolean;
  branchApplicable: boolean;
  openingBalanceDate: string | null;
  primaryGroup: string | null;
  groupNature: string | null;
  bank: {
    bankName: string;
    bankBranch: string | null;
    accountHolderName: string;
    bankAccountNumberMasked: string | null;
    ifscCode: string;
    bankAccountType: string;
    upiId: string | null;
    openingBankBalance: number | null;
    bankReconciliation: boolean;
  } | null;
  tax: {
    gstApplicable: boolean;
    gstin: string | null;
    panNumber: string | null;
    tdsApplicable: boolean;
    tdsSection: string | null;
    taxRegistrationType: string | null;
  };
  branches: Array<{
    mappingId: number;
    branchId: number;
    branchName: string | null;
    branchCode: string | null;
    branchAccountCode: string | null;
    isDefault: boolean;
    allowBranchTransactions: boolean;
  }>;
};

export type AccountFormValues = {
  accountCode: string;
  accountName: string;
  shortName: string;
  accountGroupId: string;
  parentAccountId: string;
  accountType: string;
  accountNature: string;
  description: string;
  status: string;
  openingBalance: string;
  openingBalanceType: string;
  openingBalanceDate: string;
  allowTransactions: boolean;
  allowDirectPosting: boolean;
  reconciliationRequired: boolean;
  costCenterRequired: boolean;
  branchApplicable: boolean;
  isSystemAccount: boolean;
  bankName: string;
  bankBranch: string;
  accountHolderName: string;
  bankAccountNumber: string;
  ifscCode: string;
  bankAccountType: string;
  upiId: string;
  openingBankBalance: string;
  bankReconciliation: boolean;
  gstApplicable: boolean;
  gstin: string;
  panNumber: string;
  tdsApplicable: boolean;
  tdsSection: string;
  taxRegistrationType: string;
  branchIds: string[];
  defaultBranchId: string;
  allowBranchTransactions: boolean;
};

export const emptyAccountForm = (): AccountFormValues => ({
  accountCode: '',
  accountName: '',
  shortName: '',
  accountGroupId: '',
  parentAccountId: '',
  accountType: '',
  accountNature: 'Debit',
  description: '',
  status: 'Active',
  openingBalance: '',
  openingBalanceType: 'Debit',
  openingBalanceDate: new Date().toISOString().slice(0, 10),
  allowTransactions: true,
  allowDirectPosting: true,
  reconciliationRequired: false,
  costCenterRequired: false,
  branchApplicable: true,
  isSystemAccount: false,
  bankName: '',
  bankBranch: '',
  accountHolderName: '',
  bankAccountNumber: '',
  ifscCode: '',
  bankAccountType: 'Savings',
  upiId: '',
  openingBankBalance: '',
  bankReconciliation: true,
  gstApplicable: false,
  gstin: '',
  panNumber: '',
  tdsApplicable: false,
  tdsSection: '',
  taxRegistrationType: '',
  branchIds: [],
  defaultBranchId: '',
  allowBranchTransactions: true,
});

export type AccountListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  accountGroupId?: number;
  accountType?: string;
  branchId?: number;
  accountNature?: string;
  reconciliationStatus?: string;
  status?: string;
};

export const accountApi = {
  list: (options: AccountListFilters = {}) =>
    api
      .get('/accounts', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: AccountListRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (accountId: number) =>
    api
      .get(`/accounts/${accountId}`)
      .then((response) => unwrapApiData<AccountDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/accounts', payload)
      .then((response) =>
        unwrapApiData<{ accountId: number; accountCode: string }>(response.data)
      ),

  update: (accountId: number, payload: Record<string, unknown>) =>
    api
      .put(`/accounts/${accountId}`, payload)
      .then((response) => unwrapApiData<{ accountId: number }>(response.data)),

  deactivate: (accountId: number) =>
    api
      .patch(`/accounts/${accountId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ accountId: number; status: string }>(response.data)
      ),
};
