/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the service for the account budget management.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the BUDGET_PERIODS type.
*/
export const BUDGET_PERIODS = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
  'Custom Period',
] as const;

/*
 * This function is used to define the BUDGET_TYPES type.
*/
export const BUDGET_TYPES = [
  'Expense Budget',
  'Income Budget',
  'Asset Budget',
  'Liability Budget',
  'General Budget',
] as const;

/*
 * This function is used to define the ALLOCATION_METHODS type.
*/
export const ALLOCATION_METHODS = [
  'Equal Distribution',
  'Percentage Based',
  'Manual Allocation',
] as const;

/*
 * This function is used to define the BUDGET_STATUSES type.
*/
export const BUDGET_STATUSES = ['Draft', 'Active', 'Closed'] as const;
export const APPROVAL_LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Multi-Level'] as const;

/*
 * This function is used to define the MONTH_LABELS type.
*/
export const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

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
 * This function is used to define the BudgetAllocationRow type.
*/
export type BudgetAllocationRow = {
  allocationId?: number;
  periodKey: string;
  periodLabel: string;
  periodOrder: number;
  allocationPercentage: number | null;
  budgetAmount: number;
  actualAmount?: number;
  availableAmount?: number;
};

/*
 * This function is used to define the AccountBudgetRecord type.
*/
export type AccountBudgetRecord = {
  budgetId: number;
  budgetCode: string;
  budgetName: string;
  financialYearId: number;
  financialYearCode: string | null;
  financialYearName: string | null;
  budgetPeriod: string;
  budgetType: string;
  branchId: number;
  branchName: string | null;
  description: string | null;
  accountGroupId: number;
  accountGroupName: string | null;
  ledgerAccountId: number;
  ledgerAccountCode: string | null;
  ledgerAccountName: string | null;
  accountNature: string | null;
  costCategoryId: number | null;
  costCategoryName: string | null;
  costCenterId: number | null;
  costCenterName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  annualBudgetAmount: number;
  allocationMethod: string;
  carryForwardUnused: boolean;
  allowBudgetExceed: boolean;
  maximumExceedPercentage: number | null;
  requireApprovalForExceed: boolean;
  approvalRequired: boolean;
  approvalLevel: string | null;
  budgetOwnerId: number | null;
  budgetOwnerName: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
  approvalDate: string | null;
  allowBudgetRevision: boolean;
  revisionApprovalRequired: boolean;
  remarks: string | null;
  actualUtilized: number;
  availableAmount: number;
  utilizationPercent: number;
  budgetVariance: number;
  isExceeded: boolean;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
};

/*
 * This function is used to define the AccountBudgetDetail type.
*/
export type AccountBudgetDetail = AccountBudgetRecord & {
  allocations: BudgetAllocationRow[];
  monitoring: {
    annualBudget: number;
    actualUtilized: number;
    availableBudget: number;
    utilizationPercent: number;
    remainingPercent: number;
    budgetVariance: number;
    isExceeded: boolean;
  };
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
 * This function is used to define the AccountBudgetFormValues type.
*/
export type AccountBudgetFormValues = {
  budgetCode: string;
  budgetName: string;
  financialYearId: string;
  budgetPeriod: string;
  budgetType: string;
  branchId: string;
  description: string;
  status: string;
  accountGroupId: string;
  ledgerAccountId: string;
  accountCode: string;
  accountName: string;
  accountNature: string;
  costCategoryId: string;
  costCenterId: string;
  departmentId: string;
  annualBudgetAmount: string;
  allocationMethod: string;
  allocations: Array<{
    periodKey: string;
    periodLabel: string;
    periodOrder: number;
    allocationPercentage: string;
    budgetAmount: string;
  }>;
  carryForwardUnused: boolean;
  allowBudgetExceed: boolean;
  maximumExceedPercentage: string;
  requireApprovalForExceed: boolean;
  approvalRequired: boolean;
  approvalLevel: string;
  budgetOwnerId: string;
  approvedByName: string;
  approvalDate: string;
  allowBudgetRevision: boolean;
  revisionApprovalRequired: boolean;
  remarks: string;
};

/*
 * This function is used to define the emptyAccountBudgetForm type.
*/
export const emptyAccountBudgetForm = (): AccountBudgetFormValues => ({
  budgetCode: '',
  budgetName: '',
  financialYearId: '',
  budgetPeriod: 'Monthly',
  budgetType: 'Expense Budget',
  branchId: '',
  description: '',
  status: 'Draft',
  accountGroupId: '',
  ledgerAccountId: '',
  accountCode: '',
  accountName: '',
  accountNature: '',
  costCategoryId: '',
  costCenterId: '',
  departmentId: '',
  annualBudgetAmount: '',
  allocationMethod: 'Equal Distribution',
  allocations: [],
  carryForwardUnused: false,
  allowBudgetExceed: false,
  maximumExceedPercentage: '',
  requireApprovalForExceed: false,
  approvalRequired: false,
  approvalLevel: '',
  budgetOwnerId: '',
  approvedByName: '',
  approvalDate: '',
  allowBudgetRevision: true,
  revisionApprovalRequired: false,
  remarks: '',
});

/*
 * This function is used to define the AccountBudgetSummary type.
*/
export type AccountBudgetSummary = {
  totalBudget: number;
  actualUtilized: number;
  availableBudget: number;
  budgetExceeded: number;
};

/*
 * This function is used to define the AccountBudgetListParams type.
*/
export type AccountBudgetListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  financialYearId?: number;
  branchId?: number;
  accountGroupId?: number;
  ledgerAccountId?: number;
  costCenterId?: number;
  budgetPeriod?: string;
  status?: string;
  exceeded?: string;
};

/*
 * This function is used to define the round2 type.
*/
const round2 = (value: number) => Math.round(value * 100) / 100;

/*
 * This function is used to define the buildDefaultAllocations type.
*/
export const buildDefaultAllocations = (budgetPeriod: string, annualAmount: number) => {
  let labels: string[] = [];
  if (budgetPeriod === 'Monthly') labels = [...MONTH_LABELS];
  else if (budgetPeriod === 'Quarterly') labels = ['Q1', 'Q2', 'Q3', 'Q4'];
  else if (budgetPeriod === 'Half-Yearly') labels = ['H1', 'H2'];
  else if (budgetPeriod === 'Yearly') labels = ['Annual'];
  else labels = ['Period 1'];

  if (labels.length === 0) return [];
  const base = round2(annualAmount / labels.length);
  let allocated = 0;
  return labels.map((label, index) => {
    const amount = index === labels.length - 1 ? round2(annualAmount - allocated) : base;
    allocated = round2(allocated + amount);
    return {
      periodKey: budgetPeriod === 'Monthly' ? `M${index + 1}` : label.replace(/\s+/g, ''),
      periodLabel: label,
      periodOrder: index + 1,
      allocationPercentage: String(round2(100 / labels.length)),
      budgetAmount: String(amount),
    };
  });
};

/*
 * This function is used to define the FY_MONTH_KEYS type.
*/
export const FY_MONTH_KEYS = [
  'FY-M1',
  'FY-M2',
  'FY-M3',
  'FY-M4',
  'FY-M5',
  'FY-M6',
  'FY-M7',
  'FY-M8',
  'FY-M9',
  'FY-M10',
  'FY-M11',
  'FY-M12',
] as const;

/*
 * This function is used to define the FY_MONTH_BASE_LABELS type.
*/
export const FY_MONTH_BASE_LABELS = [
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
  'Jan',
  'Feb',
  'Mar',
] as const;

/*
 * This function is used to define the buildFyMonthLabels type.
*/
export const buildFyMonthLabels = (startYear: number) =>
  FY_MONTH_BASE_LABELS.map((label, index) => {
    const year = index < 9 ? startYear : startYear + 1;
    return `${label} ${year}`;
  });

/*
 * This function is used to define the emptyFyMonthAmounts type.
*/
export const emptyFyMonthAmounts = (): Record<string, string> =>
  Object.fromEntries(FY_MONTH_KEYS.map((key) => [key, '0']));

/*
 * This function is used to define the AccountBudgetEntryValues type.
*/
export type AccountBudgetEntryValues = {
  branchId: string;
  ledgerAccountId: string;
  financialYearId: string;
  months: Record<string, string>;
};

/*
 * This function is used to define the emptyAccountBudgetEntry type.
*/
export const emptyAccountBudgetEntry = (): AccountBudgetEntryValues => ({
  branchId: '',
  ledgerAccountId: '',
  financialYearId: '',
  months: emptyFyMonthAmounts(),
});

/*
 * This function is used to define the buildAccountBudgetEntryPayload type.
*/
export const buildAccountBudgetEntryPayload = (
  values: AccountBudgetEntryValues,
  accountName: string,
  monthLabels: string[]
) => {
  const allocations = FY_MONTH_KEYS.map((key, index) => ({
    periodKey: key,
    periodLabel: monthLabels[index] ?? FY_MONTH_BASE_LABELS[index],
    periodOrder: index + 1,
    allocationPercentage: null as number | null,
    budgetAmount: Number(values.months[key] || 0),
  }));
  const annualBudgetAmount = allocations.reduce((sum, item) => sum + item.budgetAmount, 0);

  return {
    branchId: Number(values.branchId),
    ledgerAccountId: Number(values.ledgerAccountId),
    financialYearId: values.financialYearId ? Number(values.financialYearId) : undefined,
    budgetName: `${accountName} Budget`,
    budgetPeriod: 'Monthly',
    budgetType: 'Expense Budget',
    allocationMethod: 'Manual Allocation',
    status: 'Active',
    annualBudgetAmount,
    allocations,
  };
};

/*
 * This function is used to define the accountBudgetApi type.
*/
export const accountBudgetApi = {
  list: (params: AccountBudgetListParams = {}) =>
    api
      .get('/account-budgets', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: AccountBudgetRecord[];
            page: number;
            pageSize: number;
            total: number;
            summary: AccountBudgetSummary;
            budgetPeriods: string[];
            budgetTypes: string[];
            allocationMethods: string[];
            budgetStatuses: string[];
            approvalLevels: string[];
          }>(response.data)
      ),

  meta: () =>
    api
      .get('/account-budgets/lookups/meta')
      .then(
        (response) =>
          unwrapApiData<{
            budgetPeriods: string[];
            budgetTypes: string[];
            allocationMethods: string[];
            budgetStatuses: string[];
            approvalLevels: string[];
            financialYears: FinancialYearOption[];
          }>(response.data)
      ),

  lookup: (params: {
    branchId: number;
    ledgerAccountId: number;
    financialYearId?: number;
  }) =>
    api
      .get('/account-budgets/lookup', { params })
      .then((response) => unwrapApiData<AccountBudgetDetail | null>(response.data)),

  get: (budgetId: number) =>
    api
      .get(`/account-budgets/${budgetId}`)
      .then((response) => unwrapApiData<AccountBudgetDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/account-budgets', payload)
      .then(
        (response) =>
          unwrapApiData<{ budgetId: number; budgetCode: string }>(response.data)
      ),

  update: (budgetId: number, payload: Record<string, unknown>) =>
    api
      .put(`/account-budgets/${budgetId}`, payload)
      .then((response) => unwrapApiData<{ budgetId: number }>(response.data)),

  toggleStatus: (budgetId: number) =>
    api
      .patch(`/account-budgets/${budgetId}/status`)
      .then((response) => unwrapApiData<{ budgetId: number; status: string }>(response.data)),
};
