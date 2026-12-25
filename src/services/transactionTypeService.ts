/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transaction type service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const TRANSACTION_CATEGORIES = [
  'Receipt',
  'Payment',
  'Contra',
  'Journal',
  'Collection',
  'Auction',
  'Adjustment',
  'Other',
] as const;

export const TRANSACTION_NATURES = [
  'Debit',
  'Credit',
  'Both',
  'Transfer',
  'Non-Financial',
] as const;

export const VOUCHER_TYPES = [
  'Receipt Voucher',
  'Payment Voucher',
  'Contra Voucher',
  'Journal Voucher',
  'Debit Note',
  'Credit Note',
  'Collection Voucher',
  'Auction Voucher',
] as const;

export const APPROVAL_LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Multi-Level'] as const;

export const SERIES_TYPES = ['Daily', 'Monthly', 'Yearly'] as const;
export const VAT_TYPES = ['Inclusive', 'Exclusive'] as const;

/*
 * This function is used to define the TransactionTypeEntryValues type.
*/
export type TransactionTypeEntryValues = {
  transactionTypeCode: string;
  voucherType: string;
  transactionTypeName: string;
  shortName: string;
  seriesType: string;
  vatType: string;
  voucherSeries: string;
};

/*
 * This function is used to define the emptyTransactionTypeEntry type.
*/
export const emptyTransactionTypeEntry = (): TransactionTypeEntryValues => ({
  transactionTypeCode: '',
  voucherType: 'Journal Voucher',
  transactionTypeName: '',
  shortName: '',
  seriesType: 'Daily',
  vatType: 'Inclusive',
  voucherSeries: '',
});

/*
 * This function is used to define the buildTransactionTypeEntryPayload type.
*/
export const buildTransactionTypeEntryPayload = (values: TransactionTypeEntryValues) => ({
  voucherType: values.voucherType,
  transactionTypeName: values.transactionTypeName.trim(),
  shortName: values.shortName.trim(),
  seriesType: values.seriesType || null,
  vatType: values.vatType || null,
  voucherSeries: values.voucherSeries.trim() || null,
  transactionCategory: 'Other',
  transactionNature: 'Both',
  status: 'Active',
  branchScope: 'All Branches',
});

/*
 * This function is used to define the transactionTypeEntryFromDetail type.
*/
export const transactionTypeEntryFromDetail = (
  detail: TransactionTypeRecord | TransactionTypeDetail
): TransactionTypeEntryValues => ({
  transactionTypeCode: detail.transactionTypeCode ?? '',
  voucherType: detail.voucherType ?? 'Journal Voucher',
  transactionTypeName: detail.transactionTypeName ?? '',
  shortName: detail.shortName ?? '',
  seriesType: detail.seriesType ?? 'Daily',
  vatType: detail.vatType ?? 'Inclusive',
  voucherSeries: detail.voucherSeries ?? '',
});

/*
 * This function is used to define the TransactionTypeRecord type.
*/
export type TransactionTypeRecord = {
  transactionTypeId: number;
  transactionTypeCode: string;
  transactionTypeName: string;
  shortName: string | null;
  seriesType: string | null;
  vatType: string | null;
  voucherSeries: string | null;
  transactionCategory: string;
  transactionNature: string;
  description: string | null;
  voucherType: string;
  defaultVoucherPrefix: string | null;
  autoVoucherNumber: boolean;
  allowManualVoucherNumber: boolean;
  requireNarration: boolean;
  defaultNarrationId: number | null;
  defaultNarrationTitle: string | null;
  requireReferenceNumber: boolean;
  requireAttachment: boolean;
  defaultDebitAccountId: number | null;
  defaultDebitAccountName: string | null;
  defaultDebitAccountCode: string | null;
  defaultCreditAccountId: number | null;
  defaultCreditAccountName: string | null;
  defaultCreditAccountCode: string | null;
  allowAccountOverride: boolean;
  requireCostCategory: boolean;
  requireCostCenter: boolean;
  requireBranch: boolean;
  requireAgent: boolean;
  requireMember: boolean;
  requireChitGroup: boolean;
  allowBackdatedTransaction: boolean;
  maximumBackdateDays: number | null;
  requireApproval: boolean;
  approvalLevel: string | null;
  minimumTransactionAmount: number | null;
  maximumTransactionAmount: number | null;
  allowPartialPayment: boolean;
  allowMultipleAccounts: boolean;
  allowMultipleBranches: boolean;
  allowReversal: boolean;
  requireSupportingDocument: boolean;
  branchScope: string;
  displayOrder: number | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  isSystemType: boolean;
  status: string;
  branchIds: number[];
  branchNames: string | null;
  branchCount: number;
  roleIds: number[];
  roleNames: string | null;
  userIds: number[];
  userNames: string | null;
  defaultAccountLabel: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the TransactionTypeDetail type.
*/
export type TransactionTypeDetail = TransactionTypeRecord & {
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
 * This function is used to define the TransactionTypeFormValues type.
*/
export type TransactionTypeFormValues = {
  transactionTypeCode: string;
  transactionTypeName: string;
  shortName: string;
  transactionCategory: string;
  transactionNature: string;
  description: string;
  status: string;
  voucherType: string;
  defaultVoucherPrefix: string;
  autoVoucherNumber: boolean;
  allowManualVoucherNumber: boolean;
  requireNarration: boolean;
  defaultNarrationId: string;
  requireReferenceNumber: boolean;
  requireAttachment: boolean;
  defaultDebitAccountId: string;
  defaultCreditAccountId: string;
  allowAccountOverride: boolean;
  requireCostCategory: boolean;
  requireCostCenter: boolean;
  requireBranch: boolean;
  requireAgent: boolean;
  requireMember: boolean;
  requireChitGroup: boolean;
  allowBackdatedTransaction: boolean;
  maximumBackdateDays: string;
  requireApproval: boolean;
  approvalLevel: string;
  minimumTransactionAmount: string;
  maximumTransactionAmount: string;
  allowPartialPayment: boolean;
  allowMultipleAccounts: boolean;
  allowMultipleBranches: boolean;
  allowReversal: boolean;
  requireSupportingDocument: boolean;
  branchScope: string;
  branchIds: string[];
  roleIds: string[];
  userIds: string[];
  displayOrder: string;
  effectiveFrom: string;
  effectiveTo: string;
};

/*
 * This function is used to define the emptyTransactionTypeForm type.
*/
export const emptyTransactionTypeForm = (): TransactionTypeFormValues => ({
  transactionTypeCode: '',
  transactionTypeName: '',
  shortName: '',
  transactionCategory: 'Receipt',
  transactionNature: 'Both',
  description: '',
  status: 'Active',
  voucherType: 'Receipt Voucher',
  defaultVoucherPrefix: '',
  autoVoucherNumber: true,
  allowManualVoucherNumber: false,
  requireNarration: true,
  defaultNarrationId: '',
  requireReferenceNumber: false,
  requireAttachment: false,
  defaultDebitAccountId: '',
  defaultCreditAccountId: '',
  allowAccountOverride: true,
  requireCostCategory: false,
  requireCostCenter: false,
  requireBranch: true,
  requireAgent: false,
  requireMember: false,
  requireChitGroup: false,
  allowBackdatedTransaction: false,
  maximumBackdateDays: '',
  requireApproval: false,
  approvalLevel: '',
  minimumTransactionAmount: '',
  maximumTransactionAmount: '',
  allowPartialPayment: false,
  allowMultipleAccounts: false,
  allowMultipleBranches: false,
  allowReversal: true,
  requireSupportingDocument: false,
  branchScope: 'All Branches',
  branchIds: [],
  roleIds: [],
  userIds: [],
  displayOrder: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
});

/*
 * This function is used to define the TransactionTypeSummary type.
*/
export type TransactionTypeSummary = {
  totalTransactionTypes: number;
  activeTypes: number;
  inactiveTypes: number;
  approvalRequired: number;
};

/*
 * This function is used to define the TransactionTypeListParams type.
*/
export type TransactionTypeListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  transactionCategory?: string;
  transactionNature?: string;
  voucherType?: string;
  requireApproval?: string;
  branchId?: number;
  status?: string;
};

export const transactionTypeApi = {
  list: (params: TransactionTypeListParams = {}) =>
    api
      .get('/transaction-types', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: TransactionTypeRecord[];
            page: number;
            pageSize: number;
            total: number;
            summary: TransactionTypeSummary;
            transactionCategories: string[];
            transactionNatures: string[];
            voucherTypes: string[];
            approvalLevels: string[];
          }>(response.data)
      ),

  get: (transactionTypeId: number) =>
    api
      .get(`/transaction-types/${transactionTypeId}`)
      .then((response) => unwrapApiData<TransactionTypeDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/transaction-types', payload)
      .then(
        (response) =>
          unwrapApiData<{ transactionTypeId: number; transactionTypeCode: string }>(
            response.data
          )
      ),

  update: (transactionTypeId: number, payload: Record<string, unknown>) =>
    api
      .put(`/transaction-types/${transactionTypeId}`, payload)
      .then((response) => unwrapApiData<{ transactionTypeId: number }>(response.data)),

  toggleStatus: (transactionTypeId: number) =>
    api
      .patch(`/transaction-types/${transactionTypeId}/status`)
      .then(
        (response) =>
          unwrapApiData<{ transactionTypeId: number; status: string }>(response.data)
      ),

  activate: async (transactionTypeId: number) => {
    const detail = await transactionTypeApi.get(transactionTypeId);
    if (detail.status === 'Active') {
      return { transactionTypeId, status: 'Active' as const };
    }
    return transactionTypeApi.toggleStatus(transactionTypeId);
  },

  deactivate: async (transactionTypeId: number) => {
    const detail = await transactionTypeApi.get(transactionTypeId);
    if (detail.status === 'Inactive') {
      return { transactionTypeId, status: 'Inactive' as const };
    }
    return transactionTypeApi.toggleStatus(transactionTypeId);
  },

  remove: (transactionTypeId: number) =>
    api
      .delete(`/transaction-types/${transactionTypeId}`)
      .then((response) =>
        unwrapApiData<{ transactionTypeId: number }>(response.data)
      ),
};
