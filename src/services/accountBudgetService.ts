import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const BUDGET_PERIODS = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
  'Custom Period',
] as const;

export const BUDGET_TYPES = [
  'Expense Budget',
  'Income Budget',
  'Asset Budget',
  'Liability Budget',
  'General Budget',
] as const;

export const ALLOCATION_METHODS = [
  'Equal Distribution',
  'Percentage Based',
  'Manual Allocation',
] as const;

export const BUDGET_STATUSES = ['Draft', 'Active', 'Closed'] as const;
export const APPROVAL_LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Multi-Level'] as const;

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

export type FinancialYearOption = {
  financialYearId: number;
  yearCode: string;
  yearName: string;
  status: string;
};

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

export type AccountBudgetSummary = {
  totalBudget: number;
  actualUtilized: number;
  availableBudget: number;
  budgetExceeded: number;
};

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

const round2 = (value: number) => Math.round(value * 100) / 100;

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

/** Indian FY month order: Apr → Mar */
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

export const buildFyMonthLabels = (startYear: number) =>
  FY_MONTH_BASE_LABELS.map((label, index) => {
    const year = index < 9 ? startYear : startYear + 1;
    return `${label} ${year}`;
  });

export const emptyFyMonthAmounts = (): Record<string, string> =>
  Object.fromEntries(FY_MONTH_KEYS.map((key) => [key, '0']));

export type AccountBudgetEntryValues = {
  branchId: string;
  ledgerAccountId: string;
  financialYearId: string;
  months: Record<string, string>;
};

export const emptyAccountBudgetEntry = (): AccountBudgetEntryValues => ({
  branchId: '',
  ledgerAccountId: '',
  financialYearId: '',
  months: emptyFyMonthAmounts(),
});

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
