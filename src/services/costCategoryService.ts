/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cost category service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the CostCategoryRecord type.
*/
export type CostCategoryRecord = {
  categoryId: number;
  categoryCode: string;
  categoryName: string;
  shortName: string | null;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  categoryType: string;
  costNature: string;
  description: string | null;
  status: string;
  expenseAccountGroupId: number;
  expenseAccountGroupName: string | null;
  expenseLedgerAccountId: number;
  expenseLedgerAccountName: string | null;
  expenseLedgerAccountCode: string | null;
  defaultCostCenterId: number | null;
  defaultCostCenterName: string | null;
  defaultBranchId: number | null;
  defaultBranchName: string | null;
  gstApplicable: boolean;
  inputTaxCreditApplicable: boolean;
  tdsApplicable: boolean;
  requireVoucherApproval: boolean;
  budgetApplicable: boolean;
  budgetPeriod: string | null;
  defaultBudgetAmount: number | null;
  allowBudgetExceed: boolean;
  budgetExceedLimitPercent: number | null;
  approvalRequired: boolean;
  approvalLimit: number | null;
  requireSupportingDocument: boolean;
  requireRemarks: boolean;
  branchWiseBudget: boolean;
  allowCentralOfficeUsage: boolean;
  isSystemCategory: boolean;
  displayOrder: number | null;
  branchCount: number;
  branchNames: string | null;
};

/*
 * This function is used to define the CostCategoryDetail type.
*/
export type CostCategoryDetail = CostCategoryRecord & {
  branchIds: number[];
  departmentIds: number[];
  costCenterIds: number[];
};

/*
 * This function is used to define the CostCenterOption type.
*/
export type CostCenterOption = {
  costCenterId: number;
  costCenterCode: string;
  costCenterName: string;
  status: string;
};

/*
 * This function is used to define the CostCategoryFormValues type.
*/
export type CostCategoryFormValues = {
  categoryCode: string;
  categoryName: string;
  shortName: string;
  parentCategoryId: string;
  categoryType: string;
  costNature: string;
  description: string;
  status: string;
  expenseAccountGroupId: string;
  expenseLedgerAccountId: string;
  defaultCostCenterId: string;
  defaultBranchId: string;
  gstApplicable: boolean;
  inputTaxCreditApplicable: boolean;
  tdsApplicable: boolean;
  requireVoucherApproval: boolean;
  budgetApplicable: boolean;
  budgetPeriod: string;
  defaultBudgetAmount: string;
  allowBudgetExceed: boolean;
  budgetExceedLimitPercent: string;
  approvalRequired: boolean;
  approvalLimit: string;
  requireSupportingDocument: boolean;
  requireRemarks: boolean;
  branchIds: string[];
  departmentIds: string[];
  costCenterIds: string[];
  branchWiseBudget: boolean;
  allowCentralOfficeUsage: boolean;
};

/*
 * This function is used to define the emptyCostCategoryForm type.
*/
export const emptyCostCategoryForm = (): CostCategoryFormValues => ({
  categoryCode: '',
  categoryName: '',
  shortName: '',
  parentCategoryId: '',
  categoryType: 'Indirect Cost',
  costNature: 'Variable',
  description: '',
  status: 'Active',
  expenseAccountGroupId: '',
  expenseLedgerAccountId: '',
  defaultCostCenterId: '',
  defaultBranchId: '',
  gstApplicable: false,
  inputTaxCreditApplicable: false,
  tdsApplicable: false,
  requireVoucherApproval: true,
  budgetApplicable: false,
  budgetPeriod: '',
  defaultBudgetAmount: '',
  allowBudgetExceed: false,
  budgetExceedLimitPercent: '',
  approvalRequired: true,
  approvalLimit: '',
  requireSupportingDocument: true,
  requireRemarks: false,
  branchIds: [],
  departmentIds: [],
  costCenterIds: [],
  branchWiseBudget: false,
  allowCentralOfficeUsage: false,
});

export const CATEGORY_TYPES = ['Direct Cost', 'Indirect Cost'] as const;
export const COST_NATURES = ['Fixed', 'Variable', 'Semi-Variable'] as const;
export const BUDGET_PERIODS = ['Monthly', 'Quarterly', 'Yearly'] as const;

/*
 * This function is used to define the CostCategoryListFilters type.
*/
export type CostCategoryListFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  accountName?: string;
  categoryType?: string;
  costNature?: string;
  parentCategoryId?: number;
  branchId?: number;
  costCenterId?: number;
  budgetApplicable?: string;
  status?: string;
};

/*
 * This function is used to define the CostCategoryEntryValues type.
*/
export type CostCategoryEntryValues = {
  categoryName: string;
  expenseLedgerAccountId: string;
};

/*
 * This function is used to define the emptyCostCategoryEntry type.
*/
export const emptyCostCategoryEntry = (): CostCategoryEntryValues => ({
  categoryName: '',
  expenseLedgerAccountId: '',
});

/*
 * This function is used to define the buildCostCategoryEntryPayload type.
*/
export const buildCostCategoryEntryPayload = (values: CostCategoryEntryValues) => ({
  categoryName: values.categoryName.trim(),
  expenseLedgerAccountId: Number(values.expenseLedgerAccountId),
  status: 'Active',
});

export const costCategoryApi = {
  list: (options: CostCategoryListFilters = {}) =>
    api
      .get('/cost-categories', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: CostCategoryRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  get: (categoryId: number) =>
    api
      .get(`/cost-categories/${categoryId}`)
      .then((response) => unwrapApiData<CostCategoryDetail>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/cost-categories', payload)
      .then((response) =>
        unwrapApiData<{ categoryId: number; categoryCode: string }>(response.data)
      ),

  update: (categoryId: number, payload: Record<string, unknown>) =>
    api
      .put(`/cost-categories/${categoryId}`, payload)
      .then((response) => unwrapApiData<{ categoryId: number }>(response.data)),

  activate: (categoryId: number) =>
    api
      .patch(`/cost-categories/${categoryId}/activate`)
      .then((response) =>
        unwrapApiData<{ categoryId: number; status: string }>(response.data)
      ),

  deactivate: (categoryId: number) =>
    api
      .patch(`/cost-categories/${categoryId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ categoryId: number; status: string }>(response.data)
      ),

  remove: (categoryId: number) =>
    api
      .delete(`/cost-categories/${categoryId}`)
      .then((response) => unwrapApiData<{ categoryId: number }>(response.data)),

  costCenters: () =>
    api
      .get('/cost-categories/lookups/cost-centers')
      .then((response) => unwrapApiData<CostCenterOption[]>(response.data)),
};
