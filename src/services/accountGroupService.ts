/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account group service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccountGroupRecord type.
*/
export type AccountGroupRecord = {
  groupId: number;
  groupCode: string;
  groupName: string;
  shortName: string | null;
  parentGroupId: number | null;
  parentGroupName: string | null;
  primaryGroup: string;
  groupNature: string;
  description: string | null;
  status: string;
  accountType: string;
  normalBalance: string;
  balanceSheetGroupId: number | null;
  balanceSheetGroupName: string | null;
  profitLossGroupId: number | null;
  profitLossGroupName: string | null;
  allowLedgerCreation: boolean;
  allowSubGroupCreation: boolean;
  branchApplicable: boolean;
  isSystemGroup: boolean;
  branchId: number | null;
  branchName: string | null;
  branchCode: string | null;
  displayOrder: number | null;
  openingBalanceAllowed: boolean;
  budgetApplicable: boolean;
  costCenterRequired: boolean;
  narrationRequired: boolean;
  remarks: string | null;
  ledgerCount: number;
  subGroupCount: number;
};

/*
 * This function is used to define the AccountGroupFormValues type.
*/
export type AccountGroupFormValues = {
  groupCode: string;
  groupName: string;
  shortName: string;
  parentGroupId: string;
  primaryGroup: string;
  groupNature: string;
  description: string;
  status: string;
  accountType: string;
  normalBalance: string;
  balanceSheetGroupId: string;
  profitLossGroupId: string;
  allowLedgerCreation: boolean;
  allowSubGroupCreation: boolean;
  branchApplicable: boolean;
  isSystemGroup: boolean;
  branchId: string;
  displayOrder: string;
  openingBalanceAllowed: boolean;
  budgetApplicable: boolean;
  costCenterRequired: boolean;
  narrationRequired: boolean;
  remarks: string;
};

/*
 * This function is used to define the emptyAccountGroupForm type.
*/
export const emptyAccountGroupForm = (): AccountGroupFormValues => ({
  groupCode: '',
  groupName: '',
  shortName: '',
  parentGroupId: '',
  primaryGroup: 'Assets',
  groupNature: 'Asset',
  description: '',
  status: 'Active',
  accountType: '',
  normalBalance: 'Debit',
  balanceSheetGroupId: '',
  profitLossGroupId: '',
  allowLedgerCreation: true,
  allowSubGroupCreation: true,
  branchApplicable: true,
  isSystemGroup: false,
  branchId: '',
  displayOrder: '',
  openingBalanceAllowed: true,
  budgetApplicable: false,
  costCenterRequired: false,
  narrationRequired: false,
  remarks: '',
});

export const PRIMARY_GROUPS = ['Assets', 'Liabilities', 'Capital', 'Income', 'Expenses'] as const;
export const GROUP_NATURES = ['Asset', 'Liability', 'Income', 'Expense'] as const;

/*
 * This function is used to define the resolveNormalBalance type.
*/
export const resolveNormalBalance = (nature: string) =>
  nature === 'Asset' || nature === 'Expense' ? 'Debit' : 'Credit';

/*
 * This function is used to define the AccountGroupListFilters type.
*/
export type AccountGroupListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  higher?: string;
  parentGroupName?: string;
  primaryGroup?: string;
  groupNature?: string;
  parentGroupId?: number;
  branchId?: number;
  status?: string;
};

/*
 * This function is used to define the AccountGroupEntryValues type.
*/
export type AccountGroupEntryValues = {
  groupName: string;
  parentGroupId: string;
  displayOrder: string;
};

/*
 * This function is used to define the emptyAccountGroupEntry type.
*/
export const emptyAccountGroupEntry = (): AccountGroupEntryValues => ({
  groupName: '',
  parentGroupId: '',
  displayOrder: '',
});

/*
 * This function is used to define the buildAccountGroupEntryPayload type.
*/
export const buildAccountGroupEntryPayload = (values: AccountGroupEntryValues) => ({
  groupName: values.groupName.trim(),
  parentGroupId: values.parentGroupId ? Number(values.parentGroupId) : null,
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
  status: 'Active',
});

export const accountGroupApi = {
  list: (options: AccountGroupListFilters = {}) =>
    api
      .get('/account-groups', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: AccountGroupRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (groupId: number) =>
    api
      .get(`/account-groups/${groupId}`)
      .then((response) => unwrapApiData<AccountGroupRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/account-groups', payload)
      .then((response) =>
        unwrapApiData<{ groupId: number; groupCode: string }>(response.data)
      ),

  update: (groupId: number, payload: Record<string, unknown>) =>
    api
      .put(`/account-groups/${groupId}`, payload)
      .then((response) => unwrapApiData<{ groupId: number }>(response.data)),

  activate: (groupId: number) =>
    api
      .patch(`/account-groups/${groupId}/activate`)
      .then((response) =>
        unwrapApiData<{ groupId: number; status: string }>(response.data)
      ),

  deactivate: (groupId: number) =>
    api
      .patch(`/account-groups/${groupId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ groupId: number; status: string }>(response.data)
      ),

  remove: (groupId: number) =>
    api
      .delete(`/account-groups/${groupId}`)
      .then((response) => unwrapApiData<{ groupId: number }>(response.data)),
};
