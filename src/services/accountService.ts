/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccountBranchBalance type.
*/
export type AccountBranchBalance = {
  mappingId?: number | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  branchAccountCode?: string | null;
  isDefault?: boolean;
  allowBranchTransactions?: boolean;
  openingBalance: number;
  openingBalanceType: 'Dr' | 'Cr';
  selected: boolean;
};

/*
 * This function is used to define the AccountListRecord type.
*/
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
  accessMode?: 'All' | 'Limited';
  accessLabel?: string;
  taxType?: string | null;
  billToBillAdjustment?: boolean;
  billToBillLabel?: string;
  costCenterAnalysis?: boolean;
  costCenterLabel?: string;
  phone?: string | null;
  personName?: string | null;
};

/*
 * This function is used to define the AccountDetail type.
*/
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
  taxType: string | null;
  billToBillAdjustment: boolean;
  costCenterAnalysis: boolean;
  personName: string | null;
  address1: string | null;
  address2: string | null;
  address3: string | null;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  tinNo: string | null;
  cstNo: string | null;
  mflNo: string | null;
  serviceTaxNo: string | null;
  panNo: string | null;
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
  branches: AccountBranchBalance[];
};

/*
 * This function is used to define the AccountEntryBranchRow type.
*/
export type AccountEntryBranchRow = {
  branchId: number;
  branchName: string;
  branchCode: string;
  selected: boolean;
  openingBalance: string;
  balanceType: 'Dr' | 'Cr';
};

/*
 * This function is used to define the AccountEntryValues type.
*/
export type AccountEntryValues = {
  accountName: string;
  accountGroupId: string;
  taxType: string;
  accessMode: 'All' | 'Limited';
  personName: string;
  address1: string;
  address2: string;
  address3: string;
  pincode: string;
  phone: string;
  email: string;
  tinNo: string;
  cstNo: string;
  mflNo: string;
  serviceTaxNo: string;
  panNo: string;
  billToBillAdjustment: 'Yes' | 'No';
  costCenterAnalysis: 'Yes' | 'No';
  branchRows: AccountEntryBranchRow[];
};

export const TAX_TYPES = [
  'None',
  'Purchase 1%',
  'Purchase 2%',
  'Sales 1%',
  'Sales 2%',
  'Exempt',
] as const;

/*
 * This function is used to define the emptyAccountEntry type.
*/
export const emptyAccountEntry = (): AccountEntryValues => ({
  accountName: '',
  accountGroupId: '',
  taxType: 'None',
  accessMode: 'All',
  personName: '',
  address1: '',
  address2: '',
  address3: '',
  pincode: '',
  phone: '',
  email: '',
  tinNo: '',
  cstNo: '',
  mflNo: '',
  serviceTaxNo: '',
  panNo: '',
  billToBillAdjustment: 'No',
  costCenterAnalysis: 'No',
  branchRows: [],
});

/*
 * This function is used to define the detailToAccountEntry type.
*/
export const detailToAccountEntry = (
  detail: AccountDetail,
  allBranches: Array<{ branchID: number; branchName: string; branchCode?: string | null }>
): AccountEntryValues => {
  const mapped = new Map(
    (detail.branches ?? []).map((item) => [item.branchId, item] as const)
  );
  return {
    accountName: detail.accountName ?? '',
    accountGroupId: detail.accountGroupId ? String(detail.accountGroupId) : '',
    taxType: detail.taxType ?? 'None',
    accessMode: detail.accessMode === 'Limited' ? 'Limited' : 'All',
    personName: detail.personName ?? '',
    address1: detail.address1 ?? '',
    address2: detail.address2 ?? '',
    address3: detail.address3 ?? '',
    pincode: detail.pincode ?? '',
    phone: detail.phone ?? '',
    email: detail.email ?? '',
    tinNo: detail.tinNo ?? '',
    cstNo: detail.cstNo ?? '',
    mflNo: detail.mflNo ?? '',
    serviceTaxNo: detail.serviceTaxNo ?? '',
    panNo: detail.panNo ?? detail.tax?.panNumber ?? '',
    billToBillAdjustment: detail.billToBillAdjustment ? 'Yes' : 'No',
    costCenterAnalysis: detail.costCenterAnalysis ? 'Yes' : 'No',
    branchRows: allBranches.map((branch) => {
      const existing = mapped.get(branch.branchID);
      return {
        branchId: branch.branchID,
        branchName: branch.branchName,
        branchCode: branch.branchCode ?? '',
        selected: Boolean(existing?.selected ?? existing),
        openingBalance: String(existing?.openingBalance ?? 0),
        balanceType: existing?.openingBalanceType === 'Cr' ? 'Cr' : 'Dr',
      };
    }),
  };
};

/*
 * This function is used to define the buildAccountEntryPayload type.
*/
export const buildAccountEntryPayload = (values: AccountEntryValues) => {
  const selectedRows =
    values.accessMode === 'All'
      ? values.branchRows
      : values.branchRows.filter((row) => row.selected);

  return {
    accountName: values.accountName.trim(),
    accountGroupId: Number(values.accountGroupId),
    status: 'Active',
    accessMode: values.accessMode,
    taxType: values.taxType === 'None' ? null : values.taxType,
    billToBillAdjustment: values.billToBillAdjustment === 'Yes',
    costCenterAnalysis: values.costCenterAnalysis === 'Yes',
    costCenterRequired: values.costCenterAnalysis === 'Yes',
    personName: values.personName.trim() || null,
    address1: values.address1.trim() || null,
    address2: values.address2.trim() || null,
    address3: values.address3.trim() || null,
    pincode: values.pincode.trim() || null,
    phone: values.phone.trim() || null,
    email: values.email.trim() || null,
    tinNo: values.tinNo.trim() || null,
    cstNo: values.cstNo.trim() || null,
    mflNo: values.mflNo.trim() || null,
    serviceTaxNo: values.serviceTaxNo.trim() || null,
    panNo: values.panNo.trim() || null,
    tax: {
      panNumber: values.panNo.trim() || null,
    },
    branchIds: selectedRows.map((row) => row.branchId),
    defaultBranchId: selectedRows[0]?.branchId ?? null,
    branchBalances: values.branchRows.map((row) => ({
      branchId: row.branchId,
      selected: values.accessMode === 'All' ? true : row.selected,
      openingBalance: Number(row.openingBalance || 0),
      balanceType: row.balanceType,
    })),
  };
};

/*
 * This function is used to define the AccountListFilters type.
*/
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

/*
 * This function is used to define the AccountTreeNode type.
*/
export type AccountTreeNode = {
  id: string;
  key: string;
  label: string;
  type: 'group' | 'account';
  groupId?: number;
  accountId?: number;
  children: AccountTreeNode[];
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

  tree: (branchId: number) =>
    api
      .get('/accounts/tree', { params: { branchId } })
      .then(
        (response) =>
          unwrapApiData<{ branchId: number; nodes: AccountTreeNode[] }>(response.data)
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

  activate: (accountId: number) =>
    api
      .patch(`/accounts/${accountId}/activate`)
      .then((response) =>
        unwrapApiData<{ accountId: number; status: string }>(response.data)
      ),

  deactivate: (accountId: number) =>
    api
      .patch(`/accounts/${accountId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ accountId: number; status: string }>(response.data)
      ),

  remove: (accountId: number) =>
    api
      .delete(`/accounts/${accountId}`)
      .then((response) => unwrapApiData<{ accountId: number }>(response.data)),
};
