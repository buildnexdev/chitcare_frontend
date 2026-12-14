/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const BANK_TYPES = [
  'Public Sector',
  'Private Sector',
  'Cooperative',
  'Small Finance',
  'Payments Bank',
  'Other',
] as const;

export const ACCOUNT_TYPES = [
  'Savings',
  'Current',
  'Cash Credit',
  'Overdraft',
  'Fixed Deposit',
  'Recurring Deposit',
  'Other',
] as const;

export const ACCOUNT_USAGES = [
  'Collection',
  'Payment',
  'Office Expenses',
  'Salary',
  'Chit Operations',
  'General Banking',
] as const;

export const COMMON_BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Canara Bank',
  'Bank of Baroda',
  'Punjab National Bank',
  'Union Bank of India',
  'Indian Bank',
  'Kotak Mahindra Bank',
  'Yes Bank',
  'IDFC First Bank',
] as const;

export const APPROVAL_LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Multi-Level'] as const;
export const COMPANIES = ['Chit Solution'] as const;

/*
 * This function is used to define the BankRecord type.
*/
export type BankRecord = {
  bankId: number;
  bankCode: string;
  bankName: string;
  bankShortName: string | null;
  bankType: string;
  description: string | null;
  accountHolderName: string;
  accountNumberMasked: string | null;
  accountType: string;
  ifscCode: string;
  micrCode: string | null;
  bankBranchName: string;
  branchAddress: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  companyName: string | null;
  branchScope: string;
  defaultBranchId: number | null;
  defaultBranchName: string | null;
  responsiblePersonId: number | null;
  responsiblePersonName: string | null;
  linkedLedgerAccountId: number | null;
  linkedLedgerAccountCode: string | null;
  linkedLedgerAccountName: string | null;
  openingBalance: number;
  openingBalanceType: string;
  openingBalanceDate: string | null;
  currentBalance: number;
  reconciliationRequired: boolean;
  reconciliationPending: boolean;
  allowDirectPosting: boolean;
  allowBankTransfers: boolean;
  allowChequeTransactions: boolean;
  allowOnlineTransactions: boolean;
  upiId: string | null;
  upiEnabled: boolean;
  netBankingEnabled: boolean;
  neftEnabled: boolean;
  rtgsEnabled: boolean;
  impsEnabled: boolean;
  chequeEnabled: boolean;
  minimumTransferAmount: number | null;
  maximumTransferAmount: number | null;
  approvalRequired: boolean;
  approvalLevel: string | null;
  customerId: string | null;
  bankContactNumber: string | null;
  bankEmail: string | null;
  relationshipManager: string | null;
  accountOpeningDate: string | null;
  accountClosingDate: string | null;
  supportingDocuments: string | null;
  remarks: string | null;
  status: string;
  branchIds: number[];
  branchNames: string | null;
  branchCount: number;
  accountUsages: string[];
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the BankDetail type.
*/
export type BankDetail = BankRecord & {
  statusHistory: Array<{
    historyId: number;
    fromStatus: string | null;
    toStatus: string;
    remarks: string | null;
    changedBy: number | null;
    changedAt: string;
  }>;
};

/*
 * This function is used to define the BankFormValues type.
*/
export type BankFormValues = {
  bankCode: string;
  bankName: string;
  bankShortName: string;
  bankType: string;
  description: string;
  status: string;
  accountHolderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  accountType: string;
  ifscCode: string;
  micrCode: string;
  bankBranchName: string;
  branchAddress: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  companyName: string;
  branchScope: string;
  branchIds: string[];
  defaultBranchId: string;
  responsiblePersonId: string;
  accountUsages: string[];
  linkedLedgerAccountId: string;
  openingBalance: string;
  openingBalanceType: string;
  openingBalanceDate: string;
  reconciliationRequired: boolean;
  allowDirectPosting: boolean;
  allowBankTransfers: boolean;
  allowChequeTransactions: boolean;
  allowOnlineTransactions: boolean;
  upiId: string;
  upiEnabled: boolean;
  netBankingEnabled: boolean;
  neftEnabled: boolean;
  rtgsEnabled: boolean;
  impsEnabled: boolean;
  chequeEnabled: boolean;
  minimumTransferAmount: string;
  maximumTransferAmount: string;
  approvalRequired: boolean;
  approvalLevel: string;
  customerId: string;
  bankContactNumber: string;
  bankEmail: string;
  relationshipManager: string;
  accountOpeningDate: string;
  accountClosingDate: string;
  supportingDocuments: string;
  remarks: string;
};

/*
 * This function is used to define the emptyBankForm type.
*/
export const emptyBankForm = (): BankFormValues => ({
  bankCode: '',
  bankName: '',
  bankShortName: '',
  bankType: 'Private Sector',
  description: '',
  status: 'Active',
  accountHolderName: '',
  accountNumber: '',
  confirmAccountNumber: '',
  accountType: 'Current',
  ifscCode: '',
  micrCode: '',
  bankBranchName: '',
  branchAddress: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
  companyName: 'Chit Solution',
  branchScope: 'All Branches',
  branchIds: [],
  defaultBranchId: '',
  responsiblePersonId: '',
  accountUsages: [],
  linkedLedgerAccountId: '',
  openingBalance: '0',
  openingBalanceType: 'Debit',
  openingBalanceDate: new Date().toISOString().slice(0, 10),
  reconciliationRequired: true,
  allowDirectPosting: true,
  allowBankTransfers: true,
  allowChequeTransactions: true,
  allowOnlineTransactions: true,
  upiId: '',
  upiEnabled: false,
  netBankingEnabled: false,
  neftEnabled: true,
  rtgsEnabled: true,
  impsEnabled: true,
  chequeEnabled: true,
  minimumTransferAmount: '',
  maximumTransferAmount: '',
  approvalRequired: false,
  approvalLevel: '',
  customerId: '',
  bankContactNumber: '',
  bankEmail: '',
  relationshipManager: '',
  accountOpeningDate: new Date().toISOString().slice(0, 10),
  accountClosingDate: '',
  supportingDocuments: '',
  remarks: '',
});

/*
 * This function is used to define the BankSummary type.
*/
export type BankSummary = {
  totalBankAccounts: number;
  activeBankAccounts: number;
  totalBankBalance: number;
  reconciliationPending: number;
};

/*
 * This function is used to define the BankListParams type.
*/
export type BankListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  bankType?: string;
  accountType?: string;
  branchId?: number;
  status?: string;
  reconciliation?: string;
};

/*
 * This function is used to define the IfscLookup type.
*/
export type IfscLookup = {
  ifscCode: string;
  bankName: string;
  branchName: string;
  address: string;
  city: string;
  district: string;
  state: string;
  micrCode: string;
};

export const bankApi = {
  list: (params: BankListParams = {}) =>
    api
      .get('/banks', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: BankRecord[];
            page: number;
            pageSize: number;
            total: number;
            summary: BankSummary;
            bankTypes: string[];
            accountTypes: string[];
            accountUsages: string[];
            commonBanks: string[];
            approvalLevels: string[];
          }>(response.data)
      ),

  lookupIfsc: (code: string) =>
    api
      .get(`/banks/ifsc/${encodeURIComponent(code.trim().toUpperCase())}`)
      .then((response) => unwrapApiData<IfscLookup>(response.data)),

  get: (bankId: number) =>
    api.get(`/banks/${bankId}`).then((response) => unwrapApiData<BankDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/banks', payload)
      .then((response) => unwrapApiData<{ bankId: number; bankCode: string }>(response.data)),

  update: (bankId: number, payload: Record<string, unknown>) =>
    api
      .put(`/banks/${bankId}`, payload)
      .then((response) => unwrapApiData<{ bankId: number }>(response.data)),

  toggleStatus: (bankId: number) =>
    api
      .patch(`/banks/${bankId}/status`)
      .then((response) => unwrapApiData<{ bankId: number; status: string }>(response.data)),

  remove: (bankId: number) =>
    api
      .delete(`/banks/${bankId}`)
      .then((response) => unwrapApiData<{ bankId: number }>(response.data)),
};
