/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the standard narration service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const NARRATION_TYPES = [
  'Receipt',
  'Payment',
  'Contra',
  'Journal',
  'Purchase',
  'Sales',
  'Chit Collection',
  'Chit Auction',
  'General',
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

export const PLACEHOLDER_CATALOG = [
  { key: '{member_name}', description: 'Member name' },
  { key: '{member_code}', description: 'Member code' },
  { key: '{agent_name}', description: 'Agent name' },
  { key: '{group_code}', description: 'Chit group code' },
  { key: '{ticket_number}', description: 'Ticket number' },
  { key: '{amount}', description: 'Transaction amount' },
  { key: '{date}', description: 'Transaction date' },
  { key: '{payment_mode}', description: 'Cash / UPI / Bank' },
  { key: '{reference_no}', description: 'Transaction reference' },
  { key: '{branch_name}', description: 'Branch name' },
  { key: '{account_name}', description: 'Ledger account name' },
] as const;

export const VOUCHER_PLACEHOLDERS: Record<string, string[]> = {
  'Receipt Voucher': [
    '{member_name}',
    '{member_code}',
    '{agent_name}',
    '{amount}',
    '{date}',
    '{payment_mode}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Payment Voucher': [
    '{member_name}',
    '{member_code}',
    '{amount}',
    '{date}',
    '{payment_mode}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Contra Voucher': [
    '{amount}',
    '{date}',
    '{payment_mode}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Journal Voucher': ['{amount}', '{date}', '{reference_no}', '{branch_name}', '{account_name}'],
  'Debit Note': [
    '{member_name}',
    '{member_code}',
    '{amount}',
    '{date}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Credit Note': [
    '{member_name}',
    '{member_code}',
    '{amount}',
    '{date}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Collection Voucher': [
    '{member_name}',
    '{member_code}',
    '{agent_name}',
    '{group_code}',
    '{ticket_number}',
    '{amount}',
    '{date}',
    '{payment_mode}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
  'Auction Voucher': [
    '{member_name}',
    '{member_code}',
    '{group_code}',
    '{ticket_number}',
    '{amount}',
    '{date}',
    '{reference_no}',
    '{branch_name}',
    '{account_name}',
  ],
};

/*
 * This function is used to define the NarrationPlaceholder type.
*/
export type NarrationPlaceholder = {
  key: string;
  description: string;
};

/*
 * This function is used to define the StandardNarrationEntryValues type.
*/
export type StandardNarrationEntryValues = {
  narrationCode: string;
  narration: string;
  ledgerAccountId: string;
};

/*
 * This function is used to define the emptyStandardNarrationEntry type.
*/
export const emptyStandardNarrationEntry = (): StandardNarrationEntryValues => ({
  narrationCode: '',
  narration: '',
  ledgerAccountId: '',
});

/*
 * This function is used to define the buildStandardNarrationEntryPayload type.
*/
export const buildStandardNarrationEntryPayload = (values: StandardNarrationEntryValues) => {
  const narration = values.narration.trim();
  return {
    narrationTemplate: narration,
    narrationTitle: narration.slice(0, 80),
    narrationType: 'General',
    voucherTypes: ['Journal Voucher'],
    status: 'Active',
    branchScope: 'All Branches',
    ledgerAccountId: values.ledgerAccountId ? Number(values.ledgerAccountId) : null,
  };
};

/*
 * This function is used to define the standardNarrationEntryFromDetail type.
*/
export const standardNarrationEntryFromDetail = (
  detail: StandardNarrationRecord | StandardNarrationDetail
): StandardNarrationEntryValues => ({
  narrationCode: detail.narrationCode ?? '',
  narration: detail.narrationTemplate ?? '',
  ledgerAccountId: detail.ledgerAccountId ? String(detail.ledgerAccountId) : '',
});

/*
 * This function is used to define the StandardNarrationRecord type.
*/
export type StandardNarrationRecord = {
  narrationId: number;
  narrationCode: string;
  narrationTitle: string;
  narrationType: string;
  narrationTemplate: string;
  description: string | null;
  ledgerAccountId: number | null;
  accountName: string | null;
  branchScope: string;
  isDefault: boolean;
  allowManualEditing: boolean;
  displayOrder: number | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  status: string;
  voucherTypes: string[];
  branchIds: number[];
  branchNames: string | null;
  branchCount: number;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the StandardNarrationDetail type.
*/
export type StandardNarrationDetail = StandardNarrationRecord & {
  allowedPlaceholders: NarrationPlaceholder[];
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
 * This function is used to define the StandardNarrationFormValues type.
*/
export type StandardNarrationFormValues = {
  narrationCode: string;
  narrationTitle: string;
  narrationType: string;
  voucherTypes: string[];
  narrationTemplate: string;
  description: string;
  status: string;
  branchScope: string;
  branchIds: string[];
  isDefault: boolean;
  allowManualEditing: boolean;
  displayOrder: string;
  effectiveFrom: string;
  effectiveTo: string;
};

/*
 * This function is used to define the emptyStandardNarrationForm type.
*/
export const emptyStandardNarrationForm = (): StandardNarrationFormValues => ({
  narrationCode: '',
  narrationTitle: '',
  narrationType: 'General',
  voucherTypes: [],
  narrationTemplate: '',
  description: '',
  status: 'Active',
  branchScope: 'All Branches',
  branchIds: [],
  isDefault: false,
  allowManualEditing: true,
  displayOrder: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
});

/*
 * This function is used to define the StandardNarrationSummary type.
*/
export type StandardNarrationSummary = {
  totalNarrations: number;
  activeNarrations: number;
  inactiveNarrations: number;
  defaultNarrations: number;
};

/*
 * This function is used to define the StandardNarrationListParams type.
*/
export type StandardNarrationListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  narrationType?: string;
  voucherType?: string;
  branchId?: number;
  isDefault?: string;
  status?: string;
};

/*
 * This function is used to define the allowedPlaceholdersForVouchers type.
*/
export const allowedPlaceholdersForVouchers = (voucherTypes: string[]) => {
  const keys = new Set<string>();
  for (const voucher of voucherTypes) {
    for (const key of VOUCHER_PLACEHOLDERS[voucher] ?? []) {
      keys.add(key);
    }
  }
  return PLACEHOLDER_CATALOG.filter((item) => keys.has(item.key));
};

export const standardNarrationApi = {
  list: (params: StandardNarrationListParams = {}) =>
    api
      .get('/standard-narrations', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: StandardNarrationRecord[];
            page: number;
            pageSize: number;
            total: number;
            summary: StandardNarrationSummary;
            narrationTypes: string[];
            voucherTypes: string[];
            placeholders: NarrationPlaceholder[];
            voucherPlaceholders: Record<string, string[]>;
          }>(response.data)
      ),

  get: (narrationId: number) =>
    api
      .get(`/standard-narrations/${narrationId}`)
      .then((response) => unwrapApiData<StandardNarrationDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/standard-narrations', payload)
      .then(
        (response) =>
          unwrapApiData<{ narrationId: number; narrationCode: string }>(response.data)
      ),

  update: (narrationId: number, payload: Record<string, unknown>) =>
    api
      .put(`/standard-narrations/${narrationId}`, payload)
      .then((response) => unwrapApiData<{ narrationId: number }>(response.data)),

  toggleStatus: (narrationId: number) =>
    api
      .patch(`/standard-narrations/${narrationId}/status`)
      .then((response) => unwrapApiData<{ narrationId: number; status: string }>(response.data)),

  activate: async (narrationId: number) => {
    const detail = await standardNarrationApi.get(narrationId);
    if (detail.status === 'Active') {
      return { narrationId, status: 'Active' as const };
    }
    return standardNarrationApi.toggleStatus(narrationId);
  },

  deactivate: async (narrationId: number) => {
    const detail = await standardNarrationApi.get(narrationId);
    if (detail.status === 'Inactive') {
      return { narrationId, status: 'Inactive' as const };
    }
    return standardNarrationApi.toggleStatus(narrationId);
  },

  remove: (narrationId: number) =>
    api
      .delete(`/standard-narrations/${narrationId}`)
      .then((response) => unwrapApiData<{ narrationId: number }>(response.data)),
};
