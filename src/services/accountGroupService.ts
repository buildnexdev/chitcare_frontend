import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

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

export const resolveNormalBalance = (nature: string) =>
  nature === 'Asset' || nature === 'Expense' ? 'Debit' : 'Credit';

export type AccountGroupListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  primaryGroup?: string;
  groupNature?: string;
  parentGroupId?: number;
  branchId?: number;
  status?: string;
};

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

  deactivate: (groupId: number) =>
    api
      .patch(`/account-groups/${groupId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ groupId: number; status: string }>(response.data)
      ),
};
