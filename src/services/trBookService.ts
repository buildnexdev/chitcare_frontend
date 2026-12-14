/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the tr book service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const TR_BOOK_TYPES = [
  'Cash Book',
  'Bank Book',
  'General Transaction Register',
  'Collection Register',
  'Payment Register',
  'Other',
] as const;

export const NUMBER_RESET_FREQUENCIES = [
  'Never',
  'Financial Year',
  'Monthly',
  'Daily',
] as const;

export const COMPANIES = ['Chit Solution'] as const;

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
 * This function is used to define the TrBookRecord type.
*/
export type TrBookRecord = {
  trBookId: number;
  trBookCode: string;
  trBookName: string;
  trBookType: string;
  bookNumber: string | null;
  description: string | null;
  companyName: string | null;
  branchId: number;
  branchName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  responsiblePersonId: number | null;
  responsiblePersonName: string | null;
  financialYearId: number;
  financialYearCode: string | null;
  financialYearName: string | null;
  linkedAccountGroupId: number | null;
  linkedAccountGroupName: string | null;
  linkedLedgerAccountId: number;
  linkedLedgerAccountCode: string | null;
  linkedLedgerAccountName: string | null;
  linkedBankId: number | null;
  linkedBankName: string | null;
  accountNature: string | null;
  openingBalance: number;
  openingBalanceType: string;
  openingBalanceDate: string | null;
  currentBalance: number;
  voucherNumberPrefix: string | null;
  autoNumberGeneration: boolean;
  startingNumber: number;
  numberResetFrequency: string;
  allowBackdatedEntries: boolean;
  backdateLimitDays: number | null;
  requireNarration: boolean;
  requireReferenceNumber: boolean;
  allowManualEntry: boolean;
  requireApproval: boolean;
  displayOrder: number | null;
  allowView: boolean;
  allowEntry: boolean;
  allowEdit: boolean;
  allowApproval: boolean;
  allowExport: boolean;
  status: string;
  allowedRoleIds: number[];
  allowedUserIds: number[];
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the TrBookDetail type.
*/
export type TrBookDetail = TrBookRecord & {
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
 * This function is used to define the TrBookFormValues type.
*/
export type TrBookFormValues = {
  trBookCode: string;
  trBookName: string;
  trBookType: string;
  bookNumber: string;
  description: string;
  status: string;
  companyName: string;
  branchId: string;
  departmentId: string;
  responsiblePersonId: string;
  financialYearId: string;
  linkedAccountGroupId: string;
  linkedAccountGroupName: string;
  linkedLedgerAccountId: string;
  linkedBankId: string;
  accountNature: string;
  openingBalance: string;
  openingBalanceType: string;
  openingBalanceDate: string;
  voucherNumberPrefix: string;
  autoNumberGeneration: boolean;
  startingNumber: string;
  numberResetFrequency: string;
  allowBackdatedEntries: boolean;
  backdateLimitDays: string;
  requireNarration: boolean;
  requireReferenceNumber: boolean;
  allowManualEntry: boolean;
  requireApproval: boolean;
  displayOrder: string;
  allowedRoleIds: string[];
  allowedUserIds: string[];
  allowView: boolean;
  allowEntry: boolean;
  allowEdit: boolean;
  allowApproval: boolean;
  allowExport: boolean;
};

/*
 * This function is used to define the emptyTrBookForm type.
*/
export const emptyTrBookForm = (): TrBookFormValues => ({
  trBookCode: '',
  trBookName: '',
  trBookType: 'Cash Book',
  bookNumber: '',
  description: '',
  status: 'Active',
  companyName: 'Chit Solution',
  branchId: '',
  departmentId: '',
  responsiblePersonId: '',
  financialYearId: '',
  linkedAccountGroupId: '',
  linkedAccountGroupName: '',
  linkedLedgerAccountId: '',
  linkedBankId: '',
  accountNature: '',
  openingBalance: '0',
  openingBalanceType: 'Debit',
  openingBalanceDate: new Date().toISOString().slice(0, 10),
  voucherNumberPrefix: '',
  autoNumberGeneration: true,
  startingNumber: '1',
  numberResetFrequency: 'Never',
  allowBackdatedEntries: false,
  backdateLimitDays: '',
  requireNarration: true,
  requireReferenceNumber: false,
  allowManualEntry: true,
  requireApproval: false,
  displayOrder: '',
  allowedRoleIds: [],
  allowedUserIds: [],
  allowView: true,
  allowEntry: true,
  allowEdit: true,
  allowApproval: false,
  allowExport: true,
});

/*
 * This function is used to define the TrBookSummary type.
*/
export type TrBookSummary = {
  totalTrBooks: number;
  activeTrBooks: number;
  cashBooks: number;
  bankBooks: number;
};

/*
 * This function is used to define the TrBookListParams type.
*/
export type TrBookListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  trBookType?: string;
  branchId?: number;
  financialYearId?: number;
  linkedLedgerAccountId?: number;
  responsiblePersonId?: number;
  status?: string;
};

/*
 * This function is used to define the TrBookTransaction type.
*/
export type TrBookTransaction = {
  transactionId?: number;
  transactionDate: string;
  voucherNumber: string | null;
  referenceNumber: string | null;
  particulars: string | null;
  narration: string | null;
  debit: number;
  credit: number;
  balance: number;
  transactionType: string;
  status: string;
};

/*
 * This function is used to define the TrBookRegister type.
*/
export type TrBookRegister = {
  book: TrBookRecord;
  summary: {
    openingBalance: number;
    openingBalanceType: string;
    totalReceipts: number;
    totalPayments: number;
    closingBalance: number;
    closingBalanceType: string;
  };
  transactions: TrBookTransaction[];
};

export const trBookApi = {
  list: (params: TrBookListParams = {}) =>
    api
      .get('/tr-books', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: TrBookRecord[];
            page: number;
            pageSize: number;
            total: number;
            summary: TrBookSummary;
            trBookTypes: string[];
            numberResetFrequencies: string[];
            companies: string[];
            financialYears: FinancialYearOption[];
          }>(response.data)
      ),

  meta: () =>
    api
      .get('/tr-books/lookups/meta')
      .then(
        (response) =>
          unwrapApiData<{
            trBookTypes: string[];
            numberResetFrequencies: string[];
            companies: string[];
            financialYears: FinancialYearOption[];
          }>(response.data)
      ),

  get: (trBookId: number) =>
    api
      .get(`/tr-books/${trBookId}`)
      .then((response) => unwrapApiData<TrBookDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/tr-books', payload)
      .then(
        (response) =>
          unwrapApiData<{ trBookId: number; trBookCode: string }>(response.data)
      ),

  update: (trBookId: number, payload: Record<string, unknown>) =>
    api
      .put(`/tr-books/${trBookId}`, payload)
      .then((response) => unwrapApiData<{ trBookId: number }>(response.data)),

  toggleStatus: (trBookId: number) =>
    api
      .patch(`/tr-books/${trBookId}/status`)
      .then(
        (response) =>
          unwrapApiData<{ trBookId: number; status: string }>(response.data)
      ),

  transactions: (
    trBookId: number,
    params: {
      dateFrom?: string;
      dateTo?: string;
      voucherType?: string;
      transactionType?: string;
      memberId?: number;
      agentId?: number;
      paymentMode?: string;
      voucherStatus?: string;
    } = {}
  ) =>
    api
      .get(`/tr-books/${trBookId}/transactions`, { params })
      .then((response) => unwrapApiData<TrBookRegister>(response.data)),
};
