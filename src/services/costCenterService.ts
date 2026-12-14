/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost center service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const COST_CENTER_TYPES = [
  'Head Office',
  'Branch',
  'Department',
  'Division',
  'Project',
  'Collection Unit',
  'Other',
] as const;

export const COST_CENTER_NATURES = ['Revenue', 'Expense', 'Both'] as const;
export const BUDGET_PERIODS = ['Monthly', 'Quarterly', 'Yearly'] as const;
export const COMPANIES = ['Chit Solution'] as const;

/*
 * This function is used to define the CostCenterRecord type.
*/
export type CostCenterRecord = {
  costCenterId: number;
  costCenterCode: string;
  costCenterName: string;
  shortName: string | null;
  costCenterType: string;
  parentCostCenterId: number | null;
  parentCostCenterName: string | null;
  parentCostCenterCode: string | null;
  description: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  companyName: string | null;
  branchId: number | null;
  branchName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  reportingManagerId: number | null;
  reportingManagerName: string | null;
  responsiblePersonId: number | null;
  responsiblePersonName: string | null;
  costCenterNature: string;
  defaultAccountGroupId: number | null;
  defaultAccountGroupName: string | null;
  defaultAccountId: number | null;
  defaultAccountName: string | null;
  defaultAccountCode: string | null;
  costCategoryId: number | null;
  costCategoryName: string | null;
  costCategoryApplicable: boolean;
  budgetApplicable: boolean;
  budgetPeriod: string | null;
  budgetAmount: number | null;
  allowBudgetExceed: boolean;
  budgetExceedLimitPercent: number | null;
  allowTransactionPosting: boolean;
  requireApproval: boolean;
  requireRemarks: boolean;
  requireSupportingDocuments: boolean;
  includeInMisReports: boolean;
  displayOrder: number | null;
  isSystemCostCenter: boolean;
  status: string;
  actualExpense: number;
  budgetBalance: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

/*
 * This function is used to define the CostCenterDetail type.
*/
export type CostCenterDetail = CostCenterRecord & {
  childCostCenters: Array<{
    costCenterId: number;
    costCenterCode: string;
    costCenterName: string;
    costCenterType: string;
    status: string;
  }>;
  statusHistory: Array<{
    historyId: number;
    fromStatus: string | null;
    toStatus: string;
    remarks: string | null;
    changedBy: number | null;
    changedAt: string;
  }>;
  expenseTransactions: unknown[];
  incomeTransactions: unknown[];
  accountLedger: unknown[];
  budgetVsActual: {
    budgetAmount: number | null;
    actualExpense: number;
    actualIncome: number;
    variance: number | null;
  };
};

/*
 * This function is used to define the CostCenterFormValues type.
*/
export type CostCenterFormValues = {
  costCenterCode: string;
  costCenterName: string;
  shortName: string;
  costCenterType: string;
  parentCostCenterId: string;
  description: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  companyName: string;
  branchId: string;
  departmentId: string;
  reportingManagerId: string;
  responsiblePersonId: string;
  costCenterNature: string;
  defaultAccountGroupId: string;
  defaultAccountId: string;
  costCategoryApplicable: boolean;
  budgetApplicable: boolean;
  budgetPeriod: string;
  budgetAmount: string;
  allowBudgetExceed: boolean;
  budgetExceedLimitPercent: string;
  allowTransactionPosting: boolean;
  requireApproval: boolean;
  requireRemarks: boolean;
  requireSupportingDocuments: boolean;
  includeInMisReports: boolean;
  displayOrder: string;
};

/*
 * This function is used to define the emptyCostCenterForm type.
*/
export const emptyCostCenterForm = (): CostCenterFormValues => ({
  costCenterCode: '',
  costCenterName: '',
  shortName: '',
  costCenterType: 'Department',
  parentCostCenterId: '',
  description: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
  status: 'Active',
  companyName: 'Chit Solution',
  branchId: '',
  departmentId: '',
  reportingManagerId: '',
  responsiblePersonId: '',
  costCenterNature: 'Both',
  defaultAccountGroupId: '',
  defaultAccountId: '',
  costCategoryApplicable: true,
  budgetApplicable: false,
  budgetPeriod: '',
  budgetAmount: '',
  allowBudgetExceed: false,
  budgetExceedLimitPercent: '',
  allowTransactionPosting: true,
  requireApproval: false,
  requireRemarks: false,
  requireSupportingDocuments: false,
  includeInMisReports: true,
  displayOrder: '',
});

/*
 * This function is used to define the CostCenterListParams type.
*/
export type CostCenterListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  accountSearch?: string;
  account?: string;
  costCategoryId?: number;
  costCenterType?: string;
  parentCostCenterId?: number;
  branchId?: number;
  departmentId?: number;
  responsiblePersonId?: number;
  budgetApplicable?: string;
  status?: string;
};

/*
 * This function is used to define the CostCenterEntryValues type.
*/
export type CostCenterEntryValues = {
  costCenterName: string;
  costCategoryId: string;
  defaultAccountId: string;
};

/*
 * This function is used to define the emptyCostCenterEntry type.
*/
export const emptyCostCenterEntry = (): CostCenterEntryValues => ({
  costCenterName: '',
  costCategoryId: '',
  defaultAccountId: '',
});

/*
 * This function is used to define the buildCostCenterEntryPayload type.
*/
export const buildCostCenterEntryPayload = (values: CostCenterEntryValues) => ({
  costCenterName: values.costCenterName.trim(),
  costCategoryId: values.costCategoryId ? Number(values.costCategoryId) : null,
  defaultAccountId: values.defaultAccountId ? Number(values.defaultAccountId) : null,
  status: 'Active',
});

export const costCenterApi = {
  list: (params: CostCenterListParams = {}) =>
    api
      .get('/cost-centers', { params })
      .then(
        (response) =>
          unwrapApiData<{
            data: CostCenterRecord[];
            page: number;
            pageSize: number;
            total: number;
            costCenterTypes: string[];
            costCenterNatures: string[];
            budgetPeriods: string[];
            companies: string[];
          }>(response.data)
      ),

  get: (costCenterId: number) =>
    api
      .get(`/cost-centers/${costCenterId}`)
      .then((response) => unwrapApiData<CostCenterDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/cost-centers', payload)
      .then(
        (response) =>
          unwrapApiData<{ costCenterId: number; costCenterCode: string }>(response.data)
      ),

  update: (costCenterId: number, payload: Record<string, unknown>) =>
    api
      .put(`/cost-centers/${costCenterId}`, payload)
      .then((response) => unwrapApiData<{ costCenterId: number }>(response.data)),

  toggleStatus: (costCenterId: number) =>
    api
      .patch(`/cost-centers/${costCenterId}/status`)
      .then((response) => unwrapApiData<{ costCenterId: number; status: string }>(response.data)),

  activate: (costCenterId: number) =>
    api
      .patch(`/cost-centers/${costCenterId}/activate`)
      .then((response) => unwrapApiData<{ costCenterId: number; status: string }>(response.data)),

  deactivate: (costCenterId: number) =>
    api
      .patch(`/cost-centers/${costCenterId}/deactivate`)
      .then((response) => unwrapApiData<{ costCenterId: number; status: string }>(response.data)),

  remove: (costCenterId: number) =>
    api
      .delete(`/cost-centers/${costCenterId}`)
      .then((response) => unwrapApiData<{ costCenterId: number }>(response.data)),
};
