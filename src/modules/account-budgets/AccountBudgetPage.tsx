/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account budget page for the account budgets.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  List,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { MasterStack, masterStatusClass } from '../../components/masters/MasterCrudList';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  ALLOCATION_METHODS,
  APPROVAL_LEVELS,
  BUDGET_PERIODS,
  BUDGET_STATUSES,
  BUDGET_TYPES,
  accountBudgetApi,
  buildDefaultAllocations,
  emptyAccountBudgetForm,
  type AccountBudgetDetail,
  type AccountBudgetFormValues,
  type AccountBudgetRecord,
  type AccountBudgetSummary,
  type FinancialYearOption,
} from '../../services/accountBudgetService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { costCategoryApi, type CostCategoryRecord } from '../../services/costCategoryService';
import { costCenterApi, type CostCenterRecord } from '../../services/costCenterService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const schema = Yup.object({
  budgetName: Yup.string().trim().required('Budget name is required'),
  financialYearId: Yup.string().required('Financial year is required'),
  budgetPeriod: Yup.string().required('Budget period is required'),
  budgetType: Yup.string().required('Budget type is required'),
  branchId: Yup.string().required('Branch is required'),
  accountGroupId: Yup.string().required('Account group is required'),
  ledgerAccountId: Yup.string().required('Ledger account is required'),
  annualBudgetAmount: Yup.string().required('Annual budget amount is required'),
  status: Yup.string().required('Status is required'),
  approvalLevel: Yup.string().when('approvalRequired', {
    is: true,
    then: (s) => s.required('Approval level is required'),
    otherwise: (s) => s.nullable(),
  }),
});

/*
 * This function is used to define the PanelMode type.
*/
type PanelMode = 'create' | 'edit' | 'view';

const LIST_PATH = '/masters/account-budgets';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the toForm type.
*/
const toForm = (detail: AccountBudgetDetail | AccountBudgetRecord): AccountBudgetFormValues => ({
  ...emptyAccountBudgetForm(),
  budgetCode: detail.budgetCode,
  budgetName: detail.budgetName,
  financialYearId: String(detail.financialYearId),
  budgetPeriod: detail.budgetPeriod,
  budgetType: detail.budgetType,
  branchId: String(detail.branchId),
  description: detail.description ?? '',
  status: detail.status,
  accountGroupId: String(detail.accountGroupId),
  ledgerAccountId: String(detail.ledgerAccountId),
  accountCode: detail.ledgerAccountCode ?? '',
  accountName: detail.ledgerAccountName ?? '',
  accountNature: detail.accountNature ?? '',
  costCategoryId: detail.costCategoryId ? String(detail.costCategoryId) : '',
  costCenterId: detail.costCenterId ? String(detail.costCenterId) : '',
  departmentId: detail.departmentId ? String(detail.departmentId) : '',
  annualBudgetAmount: String(detail.annualBudgetAmount),
  allocationMethod: detail.allocationMethod,
  allocations:
    'allocations' in detail
      ? detail.allocations.map((item) => ({
          periodKey: item.periodKey,
          periodLabel: item.periodLabel,
          periodOrder: item.periodOrder,
          allocationPercentage:
            item.allocationPercentage === null ? '' : String(item.allocationPercentage),
          budgetAmount: String(item.budgetAmount),
        }))
      : buildDefaultAllocations(detail.budgetPeriod, detail.annualBudgetAmount),
  carryForwardUnused: detail.carryForwardUnused,
  allowBudgetExceed: detail.allowBudgetExceed,
  maximumExceedPercentage:
    detail.maximumExceedPercentage === null ? '' : String(detail.maximumExceedPercentage),
  requireApprovalForExceed: detail.requireApprovalForExceed,
  approvalRequired: detail.approvalRequired,
  approvalLevel: detail.approvalLevel ?? '',
  budgetOwnerId: detail.budgetOwnerId ? String(detail.budgetOwnerId) : '',
  approvedByName: detail.approvedByName ?? '',
  approvalDate: detail.approvalDate ? String(detail.approvalDate).slice(0, 10) : '',
  allowBudgetRevision: detail.allowBudgetRevision,
  revisionApprovalRequired: detail.revisionApprovalRequired,
  remarks: detail.remarks ?? '',
});

/*
 * This function is used to define the buildPayload type.
*/
const buildPayload = (values: AccountBudgetFormValues) => ({
  budgetCode: values.budgetCode.trim() || null,
  budgetName: values.budgetName.trim(),
  financialYearId: Number(values.financialYearId),
  budgetPeriod: values.budgetPeriod,
  budgetType: values.budgetType,
  branchId: Number(values.branchId),
  description: values.description.trim() || null,
  status: values.status,
  accountGroupId: Number(values.accountGroupId),
  ledgerAccountId: Number(values.ledgerAccountId),
  costCategoryId: values.costCategoryId ? Number(values.costCategoryId) : null,
  costCenterId: values.costCenterId ? Number(values.costCenterId) : null,
  departmentId: values.departmentId ? Number(values.departmentId) : null,
  annualBudgetAmount: Number(values.annualBudgetAmount),
  allocationMethod: values.allocationMethod,
  allocations: values.allocations.map((item) => ({
    periodKey: item.periodKey,
    periodLabel: item.periodLabel,
    periodOrder: item.periodOrder,
    allocationPercentage: item.allocationPercentage
      ? Number(item.allocationPercentage)
      : null,
    budgetAmount: Number(item.budgetAmount || 0),
  })),
  carryForwardUnused: values.carryForwardUnused,
  allowBudgetExceed: values.allowBudgetExceed,
  maximumExceedPercentage: values.maximumExceedPercentage
    ? Number(values.maximumExceedPercentage)
    : null,
  requireApprovalForExceed: values.requireApprovalForExceed,
  approvalRequired: values.approvalRequired,
  approvalLevel: values.approvalLevel || null,
  budgetOwnerId: values.budgetOwnerId ? Number(values.budgetOwnerId) : null,
  allowBudgetRevision: values.allowBudgetRevision,
  revisionApprovalRequired: values.revisionApprovalRequired,
  remarks: values.remarks.trim() || null,
});

/*
 * This function is used to define the Toggle type.
*/
const Toggle = ({
  name,
  label,
  disabled,
}: {
  name: string;
  label: string;
  disabled?: boolean;
}) => (
  <div className="form-check form-switch">
    <Field type="checkbox" name={name} className="form-check-input" id={name} disabled={disabled} />
    <label className="form-check-label" htmlFor={name}>
      {label}
    </label>
  </div>
);

/*
 * This function is used to define the AccountBudgetPage type.
*/
export default function AccountBudgetPage() {
  const { canAdd, canEdit, canCancel } = useListPermissions(LIST_PATH);
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<AccountBudgetRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accountGroups, setAccountGroups] = useState<AccountGroupRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [costCategories, setCostCategories] = useState<CostCategoryRecord[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenterRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);
  const [summary, setSummary] = useState<AccountBudgetSummary>({
    totalBudget: 0,
    actualUtilized: 0,
    availableBudget: 0,
    budgetExceeded: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterFy, setFilterFy] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterAccountId, setFilterAccountId] = useState('');
  const [filterCostCenterId, setFilterCostCenterId] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterExceeded, setFilterExceeded] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    fy: '',
    branchId: '',
    groupId: '',
    accountId: '',
    costCenterId: '',
    period: '',
    status: '',
    exceeded: '',
  });
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );
  const [pendingToggle, setPendingToggle] = useState<AccountBudgetRecord | null>(null);
  const [toggling, setToggling] = useState(false);
  const { budgetId: routeBudgetId } = useParams<{ budgetId?: string }>();
  const panelMode: PanelMode | null = location.pathname.endsWith('/add')
    ? 'create'
    : routeBudgetId && location.pathname.endsWith('/edit')
      ? 'edit'
      : routeBudgetId && location.pathname.endsWith('/view')
        ? 'view'
        : null;
  const [editing, setEditing] = useState<AccountBudgetDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const pageSize = 50;

  /* Load records */
  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await accountBudgetApi.list({
        page,
        pageSize,
        search: query || undefined,
        financialYearId: appliedFilters.fy ? Number(appliedFilters.fy) : undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        accountGroupId: appliedFilters.groupId ? Number(appliedFilters.groupId) : undefined,
        ledgerAccountId: appliedFilters.accountId
          ? Number(appliedFilters.accountId)
          : undefined,
        costCenterId: appliedFilters.costCenterId
          ? Number(appliedFilters.costCenterId)
          : undefined,
        budgetPeriod: appliedFilters.period || undefined,
        status: appliedFilters.status || undefined,
        exceeded: appliedFilters.exceeded || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account budgets.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  /* Load lookups */
  const loadLookups = useCallback(async () => {
    try {
      const [
        meta,
        branchResult,
        groupResult,
        accountResult,
        categoryResult,
        centerResult,
        deptResult,
        userResult,
      ] = await Promise.all([
        accountBudgetApi.meta(),
        branchApi.list({ page: 1, pageSize: 100 }),
        accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        costCategoryApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        costCenterApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        departmentApi.list({ page: 1, pageSize: 200 }),
        branchApi.managers(),
      ]);
      setFinancialYears(meta.financialYears);
      setBranches(branchResult.data);
      setAccountGroups(groupResult.data);
      setAccounts(accountResult.data);
      setCostCategories(categoryResult.data);
      setCostCenters(centerResult.data);
      setDepartments(deptResult.data);
      setUsers(userResult.data);
    } catch {
      // Lookups are best-effort.
    }
  }, []);

  /* Load records */
  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  /* Load lookups */
  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  /* Flash */
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  /* State */
  useEffect(() => {
    const state = location.state as { openCreate?: boolean; flash?: string } | null;
    if (state?.flash) {
      setFlash(state.flash);
      navigate(location.pathname, { replace: true, state: {} });
      return;
    }
    if (state?.openCreate) {
      navigate(`${LIST_PATH}/add`, { replace: true });
    }
  }, [location, navigate]);

  /* Route budget id */
  useEffect(() => {
    if (!routeBudgetId || (panelMode !== 'edit' && panelMode !== 'view')) {
      setEditing(null);
      setDetailError('');
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError('');
    accountBudgetApi
      .get(Number(routeBudgetId))
      .then((detail) => {
        if (!cancelled) setEditing(detail);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetailError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data
              ?.message) ?? 'Unable to load account budget.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [routeBudgetId, panelMode]);

  /* Open create */
  const openCreate = () => navigate(`${LIST_PATH}/add`);
  /* Open edit */
  const openEdit = (record: AccountBudgetRecord) =>
    navigate(`${LIST_PATH}/${record.budgetId}/edit`);
  /* Open view */
  const openView = (record: AccountBudgetRecord) =>
    navigate(`${LIST_PATH}/${record.budgetId}/view`);
  /* Close panel */
  const closePanel = () => navigate(LIST_PATH);

  /* Handle toggle status */
  const handleToggleStatus = async () => {
    const record = pendingToggle;
    if (!record) return;
    const action = record.status === 'Closed' ? 'reactivate' : 'close';
    setToggling(true);
    try {
      await accountBudgetApi.toggleStatus(record.budgetId);
      notifySuccess(action === 'close' ? 'Budget closed.' : 'Budget reactivated.');
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        'Status update failed',
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} budget.`
      );
    } finally {
      setToggling(false);
    }
  };

  /* Apply filters */
  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      fy: filterFy,
      branchId: filterBranchId,
      groupId: filterGroupId,
      accountId: filterAccountId,
      costCenterId: filterCostCenterId,
      period: filterPeriod,
      status: filterStatus,
      exceeded: filterExceeded,
    });
  };

  /* Clear filters */
  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterFy('');
    setFilterBranchId('');
    setFilterGroupId('');
    setFilterAccountId('');
    setFilterCostCenterId('');
    setFilterPeriod('');
    setFilterStatus('');
    setFilterExceeded('');
    setAppliedFilters({
      fy: '',
      branchId: '',
      groupId: '',
      accountId: '',
      costCenterId: '',
      period: '',
      status: '',
      exceeded: '',
    });
    setPage(1);
  };

  /* Unique code */
  const uniqueCode = useEntryUniqueCode(
    panelMode === 'create' ? 'budget' : undefined,
    editing?.budgetCode
  );

  /* Initial values */
  const initialValues = useMemo(() => {
    if (editing) return toForm(editing);
    const form = emptyAccountBudgetForm();
    form.budgetCode = uniqueCode.code;
    form.allocations = buildDefaultAllocations('Monthly', 0);
    if (financialYears[0]) form.financialYearId = String(financialYears[0].financialYearId);
    return form;
  }, [editing, financialYears, uniqueCode.code]);

  /* Total pages */
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Account Budget'
      : panelMode === 'edit'
        ? 'Edit Account Budget'
        : 'Add Account Budget';

  /* Summary cards */
  const summaryCards = useMemo(
    () => [
      { label: 'Total Budget', value: money(summary.totalBudget), tone: 'is-blue' },
      { label: 'Actual Utilized', value: money(summary.actualUtilized), tone: 'is-amber' },
      { label: 'Available Budget', value: money(summary.availableBudget), tone: 'is-green' },
      { label: 'Budgets Exceeded', value: String(summary.budgetExceeded), tone: 'is-red' },
    ],
    [summary]
  );

  /* Panel mode */
  if (!panelMode) return (
    <div className="cg-list-page">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Wallet size={18} />
            </span>
            <h2 className="cg-list-title">Account Budgets</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={openCreate}>
              <Plus size={16} />
              Add Budget
            </button>
            ) : null}
          </div>
        </header>

        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        <div className="mc-stats">
          {summaryCards.map((card) => (
            <div className={`mc-stat ${card.tone}`} key={card.label}>
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </div>
          ))}
        </div>

        <div className="cg-list-filters">
          <label className="cg-filter-field mc-filter-search">
            <span>Search</span>
            <div className="mc-search-input">
              <Search size={14} aria-hidden="true" />
              <input
                placeholder="Code or name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </label>
          <label className="cg-filter-field">
            <span>Financial Year</span>
            <select value={filterFy} onChange={(event) => setFilterFy(event.target.value)}>
              <option value="">All</option>
              {financialYears.map((item) => (
                <option key={item.financialYearId} value={item.financialYearId}>
                  {item.yearName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Branch</span>
            <select
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">All</option>
              {branches.map((item) => (
                <option key={item.branchID} value={item.branchID}>
                  {item.branchName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Account Group</span>
            <select value={filterGroupId} onChange={(event) => setFilterGroupId(event.target.value)}>
              <option value="">All</option>
              {accountGroups.map((item) => (
                <option key={item.groupId} value={item.groupId}>
                  {item.groupName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Ledger Account</span>
            <select
              value={filterAccountId}
              onChange={(event) => setFilterAccountId(event.target.value)}
            >
              <option value="">All</option>
              {accounts.map((item) => (
                <option key={item.accountId} value={item.accountId}>
                  {item.accountCode} — {item.accountName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Cost Center</span>
            <select
              value={filterCostCenterId}
              onChange={(event) => setFilterCostCenterId(event.target.value)}
            >
              <option value="">All</option>
              {costCenters.map((item) => (
                <option key={item.costCenterId} value={item.costCenterId}>
                  {item.costCenterName}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Period</span>
            <select value={filterPeriod} onChange={(event) => setFilterPeriod(event.target.value)}>
              <option value="">All</option>
              {BUDGET_PERIODS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Status</span>
            <select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}>
              <option value="">All</option>
              {BUDGET_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="cg-filter-field">
            <span>Exceeded</span>
            <select
              value={filterExceeded}
              onChange={(event) => setFilterExceeded(event.target.value)}
            >
              <option value="">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
          <div className="cg-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
              View
            </button>
            <button type="button" className="mc-clear-btn" onClick={clearFilters}>
              <RotateCcw size={14} />
              Clear
            </button>
          </div>
        </div>

        {error ? (
          <div className="alert alert-danger py-2 px-3 mx-3 mt-2 mb-0 small">{error}</div>
        ) : null}

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table enr-table lv-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th>Budget</th>
                <th>Financial Year</th>
                <th>Account</th>
                <th>Branch</th>
                <th>Period</th>
                <th className="is-end">Budget</th>
                <th className="is-end">Actual</th>
                <th className="is-end">Available</th>
                <th>Utilization</th>
                <th>Status</th>
                <th className="is-center">View</th>
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Active</th> : null}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} className="cg-table-state">
                    <LoadingSpinner label="Loading account budgets…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={14} className="cg-table-state">
                    No account budgets found.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const utilization = Math.max(0, Math.min(100, record.utilizationPercent));
                  return (
                    <tr key={record.budgetId}>
                      <td className="is-center">{(page - 1) * pageSize + index + 1}</td>
                      <td>
                        <MasterStack title={record.budgetName} sub={record.budgetCode} />
                      </td>
                      <td className="is-nowrap">{record.financialYearName ?? '—'}</td>
                      <td>
                        <MasterStack
                          title={record.ledgerAccountName ?? '—'}
                          sub={record.accountGroupName ?? record.ledgerAccountCode}
                        />
                      </td>
                      <td>{record.branchName ?? '—'}</td>
                      <td>
                        <span className="mc-badge">{record.budgetPeriod}</span>
                      </td>
                      <td className="is-end cg-amount">{money(record.annualBudgetAmount)}</td>
                      <td className="is-end">{money(record.actualUtilized)}</td>
                      <td className="is-end">{money(record.availableAmount)}</td>
                      <td style={{ minWidth: 120 }}>
                        <div className="mc-progress" title={`${record.utilizationPercent.toFixed(1)}%`}>
                          <span
                            className={record.isExceeded ? 'is-over' : utilization > 80 ? 'is-warn' : ''}
                            style={{ width: `${utilization}%` }}
                          />
                        </div>
                        <small className={record.isExceeded ? 'text-danger fw-semibold' : 'text-muted'}>
                          {record.utilizationPercent.toFixed(1)}%
                        </small>
                      </td>
                      <td>
                        <span className={`enr-status ${masterStatusClass(record.status)}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          onClick={() => void openView(record)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      {canEdit ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title={record.status === 'Closed' ? 'Closed budgets cannot be edited' : 'Edit'}
                          disabled={record.status === 'Closed'}
                          onClick={() => void openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      ) : null}
                      {canCancel ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className={`cg-action-btn ${record.status === 'Closed' ? 'is-edit' : 'is-close'}`}
                          title={record.status === 'Closed' ? 'Reactivate' : 'Close budget'}
                          onClick={() => setPendingToggle(record)}
                        >
                          <Power size={14} />
                        </button>
                      </td>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}-
            {Math.min(page * pageSize, total)} of {total}
          </div>
          <div className="cg-footer-controls">
            <div className="cg-pager">
              <button
                type="button"
                className="cg-pager-btn"
                disabled={page <= 1 || loading}
                onClick={() => setPage(1)}
                title="First page"
              >
                <ChevronFirst size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                title="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                title="Next page"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.status === 'Closed' ? 'Reactivate Budget' : 'Close Budget'}
        message={
          pendingToggle
            ? `${pendingToggle.status === 'Closed' ? 'Reactivate' : 'Close'} budget "${pendingToggle.budgetName}"?`
            : ''
        }
        confirmLabel={pendingToggle?.status === 'Closed' ? 'Reactivate' : 'Close Budget'}
        danger={pendingToggle?.status !== 'Closed'}
        busy={toggling}
        onCancel={() => {
          if (!toggling) setPendingToggle(null);
        }}
        onConfirm={() => {
          void handleToggleStatus();
        }}
      />
    </div>
  );

  /* Detail loading */
  if (panelMode !== 'create' && (detailLoading || detailError || !editing)) {
    return (
      <div className="sc-page">
        <div className="sc-card ab-page">
          <div className="sc-head">
            <div className="sc-head-text">
              <h1 className="sc-title">{panelTitle}</h1>
            </div>
            <button type="button" className="sc-btn sc-btn--list" onClick={closePanel}>
              <List size={14} />
              Go To List
            </button>
          </div>
          <div className="sc-section">
            {detailError ? (
              <div className="alert alert-danger py-2 mb-0">{detailError}</div>
            ) : (
              <LoadingSpinner label="Loading account budget…" />
            )}
          </div>
        </div>
      </div>
    );
  }

  /* Formik component */
  return (
    <div className="sc-page">
      <div className="sc-card ab-page">
        <div className="sc-head">
          <div className="sc-head-text d-flex align-items-center gap-2">
            <span className="branch-offcanvas-icon" aria-hidden="true">
              <Wallet size={20} />
            </span>
            <div>
              <h1 className="sc-title">{panelTitle}</h1>
              <p className="sc-subtitle mb-0">
                {editing ? `${editing.budgetCode} · ` : ''}Basic details, account selection,
                amount allocation and approval settings.
              </p>
            </div>
          </div>
          <EntryUniqueCode label="Budget Code" value={editing?.budgetCode || uniqueCode.code} />
          <button type="button" className="sc-btn sc-btn--list" onClick={closePanel}>
            <List size={14} />
            Go To List
          </button>
        </div>

        <div className="ab-page-body">
          {panelMode === 'view' && editing?.monitoring ? (
            <div className="mc-stats ab-monitor">
              <div className="mc-stat is-blue">
                <span>Annual Budget</span>
                <strong>{money(editing.monitoring.annualBudget)}</strong>
              </div>
              <div className="mc-stat is-amber">
                <span>Actual Utilized</span>
                <strong>{money(editing.monitoring.actualUtilized)}</strong>
              </div>
              <div className="mc-stat is-green">
                <span>Available Budget</span>
                <strong>{money(editing.monitoring.availableBudget)}</strong>
              </div>
              <div className="mc-stat is-red">
                <span>Utilization</span>
                <strong>{editing.monitoring.utilizationPercent.toFixed(1)}%</strong>
                <small>{editing.monitoring.remainingPercent.toFixed(1)}% remaining</small>
              </div>
            </div>
          ) : null}

          <Formik
            initialValues={initialValues}
            enableReinitialize
            validationSchema={schema}
            onSubmit={async (values, helpers) => {
              if (panelMode === 'view') return;
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await accountBudgetApi.update(editing.budgetId, payload);
                } else {
                  await accountBudgetApi.create(payload);
                }
                helpers.setSubmitting(false);
                await loadRecords();
                navigate(LIST_PATH, {
                  state: {
                    flash:
                      panelMode === 'edit'
                        ? `Budget "${values.budgetName}" updated successfully.`
                        : `Budget "${values.budgetName}" created successfully.`,
                  },
                });
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save account budget.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const readOnly = panelMode === 'view';
              const filteredAccounts = values.accountGroupId
                ? accounts.filter(
                    (item) => String(item.accountGroupId) === values.accountGroupId
                  )
                : accounts;
              const allocationTotal = values.allocations.reduce(
                (sum, item) => sum + Number(item.budgetAmount || 0),
                0
              );
              const annual = Number(values.annualBudgetAmount || 0);

              const refreshAllocations = (
                period: string,
                method: string,
                annualAmount: number,
                current = values.allocations
              ) => {
                if (method === 'Manual Allocation' && current.length > 0) {
                  return current;
                }
                if (method === 'Percentage Based' && current.length > 0) {
                  return current.map((item) => {
                    const pct = Number(item.allocationPercentage || 0);
                    return {
                      ...item,
                      budgetAmount: String(Math.round(((annualAmount * pct) / 100) * 100) / 100),
                    };
                  });
                }
                return buildDefaultAllocations(period, annualAmount);
              };

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Budget Code <span className="req">*</span>
                        </label>
                        <Field
                          name="budgetCode"
                          className="form-control"
                          disabled={readOnly || panelMode === 'edit'}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Budget Name <span className="req">*</span>
                        </label>
                        <Field name="budgetName" className="form-control" disabled={readOnly} />
                        <ErrorMessage
                          name="budgetName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Financial Year <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="financialYearId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {financialYears.map((item) => (
                            <option key={item.financialYearId} value={item.financialYearId}>
                              {item.yearName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="financialYearId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Budget Period <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="budgetPeriod"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const period = event.target.value;
                            void setFieldValue('budgetPeriod', period);
                            void setFieldValue(
                              'allocations',
                              refreshAllocations(
                                period,
                                values.allocationMethod,
                                Number(values.annualBudgetAmount || 0),
                                []
                              )
                            );
                          }}
                        >
                          {BUDGET_PERIODS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Budget Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="budgetType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {BUDGET_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Branch <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {branches.map((item) => (
                            <option key={item.branchID} value={item.branchID}>
                              {item.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="branchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Status <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="status"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {BUDGET_STATUSES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Description</label>
                        <Field
                          as="textarea"
                          name="description"
                          className="form-control"
                          rows={2}
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">B. Account Selection</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Account Group <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="accountGroupId"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('accountGroupId', event.target.value);
                            void setFieldValue('ledgerAccountId', '');
                            void setFieldValue('accountCode', '');
                            void setFieldValue('accountName', '');
                            void setFieldValue('accountNature', '');
                          }}
                        >
                          <option value="">Select</option>
                          {accountGroups.map((item) => (
                            <option key={item.groupId} value={item.groupId}>
                              {item.groupName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="accountGroupId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Ledger Account <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="ledgerAccountId"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const accountId = event.target.value;
                            void setFieldValue('ledgerAccountId', accountId);
                            const selected = accounts.find(
                              (item) => String(item.accountId) === accountId
                            );
                            void setFieldValue('accountCode', selected?.accountCode ?? '');
                            void setFieldValue('accountName', selected?.accountName ?? '');
                            void setFieldValue('accountNature', selected?.accountNature ?? '');
                          }}
                        >
                          <option value="">Select</option>
                          {filteredAccounts.map((item) => (
                            <option key={item.accountId} value={item.accountId}>
                              {item.accountCode} — {item.accountName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="ledgerAccountId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Account Code</label>
                        <Field name="accountCode" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Account Name</label>
                        <Field name="accountName" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Account Nature</label>
                        <Field name="accountNature" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Cost Category</label>
                        <Field
                          as="select"
                          name="costCategoryId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {costCategories.map((item) => (
                            <option key={item.categoryId} value={item.categoryId}>
                              {item.categoryName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Cost Center</label>
                        <Field
                          as="select"
                          name="costCenterId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {costCenters.map((item) => (
                            <option key={item.costCenterId} value={item.costCenterId}>
                              {item.costCenterName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Department</label>
                        <Field
                          as="select"
                          name="departmentId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {departments.map((item) => (
                            <option key={item.departmentId} value={item.departmentId}>
                              {item.departmentName}
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Budget Amount Configuration</h6>
                    <div className="row g-3 mb-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Annual Budget Amount <span className="req">*</span>
                        </label>
                        <Field
                          name="annualBudgetAmount"
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const amount = Number(event.target.value || 0);
                            void setFieldValue('annualBudgetAmount', event.target.value);
                            void setFieldValue(
                              'allocations',
                              refreshAllocations(
                                values.budgetPeriod,
                                values.allocationMethod,
                                amount,
                                values.allocations
                              )
                            );
                          }}
                        />
                        <ErrorMessage
                          name="annualBudgetAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Budget Allocation Method
                        </label>
                        <Field
                          as="select"
                          name="allocationMethod"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const method = event.target.value;
                            void setFieldValue('allocationMethod', method);
                            void setFieldValue(
                              'allocations',
                              refreshAllocations(
                                values.budgetPeriod,
                                method,
                                Number(values.annualBudgetAmount || 0),
                                values.allocations
                              )
                            );
                          }}
                        >
                          {ALLOCATION_METHODS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4 d-flex align-items-end">
                        <div className="w-100">
                          <div className="text-muted small">Allocation Total</div>
                          <div
                            className={`fw-semibold ${
                              Math.abs(allocationTotal - annual) > 0.05 ? 'text-danger' : ''
                            }`}
                          >
                            {money(allocationTotal)}
                          </div>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="carryForwardUnused"
                          label="Carry Forward Unused Budget"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowBudgetExceed"
                          label="Allow Budget Exceed"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Maximum Exceed Percentage
                        </label>
                        <Field
                          name="maximumExceedPercentage"
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                          disabled={readOnly || !values.allowBudgetExceed}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireApprovalForExceed"
                          label="Require Approval for Exceed"
                          disabled={readOnly}
                        />
                      </div>
                    </div>

                    <div className="ab-alloc-head">
                      <span>Period Allocation</span>
                      <span
                        className={`mc-badge ${
                          Math.abs(allocationTotal - annual) < 0.01 ? 'is-success' : 'is-warning'
                        }`}
                      >
                        Total {money(allocationTotal)} / {money(annual)}
                      </span>
                    </div>
                    <div className="ab-alloc-grid">
                      {values.allocations.map((item, index) => (
                        <div className="ab-alloc-item" key={item.periodKey}>
                          <label className="form-label branch-form-label">
                            {item.periodLabel}
                          </label>
                          <div className="d-flex gap-1">
                            {values.allocationMethod === 'Percentage Based' ? (
                              <div className="input-group input-group-sm ab-alloc-pct">
                                <Field
                                  name={`allocations.${index}.allocationPercentage`}
                                  type="number"
                                  className="form-control"
                                  disabled={readOnly}
                                  onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                    const pct = Number(event.target.value || 0);
                                    void setFieldValue(
                                      `allocations.${index}.allocationPercentage`,
                                      event.target.value
                                    );
                                    void setFieldValue(
                                      `allocations.${index}.budgetAmount`,
                                      String(Math.round(((annual * pct) / 100) * 100) / 100)
                                    );
                                  }}
                                />
                                <span className="input-group-text">%</span>
                              </div>
                            ) : null}
                            <div className="input-group input-group-sm">
                              <span className="input-group-text">₹</span>
                              <Field
                                name={`allocations.${index}.budgetAmount`}
                                type="number"
                                className="form-control"
                                disabled={
                                  readOnly || values.allocationMethod === 'Equal Distribution'
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <small className="text-muted d-block mt-2">
                      Period allocation total must equal the annual budget amount.
                    </small>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Approval & Control Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <Toggle
                          name="approvalRequired"
                          label="Approval Required"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Approval Level</label>
                        <Field
                          as="select"
                          name="approvalLevel"
                          className="form-select"
                          disabled={readOnly || !values.approvalRequired}
                        >
                          <option value="">Select</option>
                          {APPROVAL_LEVELS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="approvalLevel"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Budget Owner</label>
                        <Field
                          as="select"
                          name="budgetOwnerId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {users.map((item) => (
                            <option key={item.userID} value={item.userID}>
                              {item.fullName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Approved By</label>
                        <Field name="approvedByName" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Approval Date</label>
                        <Field name="approvalDate" className="form-control" disabled />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowBudgetRevision"
                          label="Allow Budget Revision"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="revisionApprovalRequired"
                          label="Revision Approval Required"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Remarks</label>
                        <Field
                          as="textarea"
                          name="remarks"
                          className="form-control"
                          rows={2}
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  {panelMode === 'view' ? (
                    <div className="ab-panel-footer">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={closePanel}
                      >
                        Close
                      </button>
                      {canEdit ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={editing?.status === 'Closed'}
                        onClick={() => navigate(`${LIST_PATH}/${routeBudgetId}/edit`)}
                      >
                        <Pencil size={14} className="me-1" />
                        Edit
                      </button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="ab-panel-footer">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={closePanel}
                      >
                        <X size={14} className="me-1" />
                        Cancel
                      </button>
                      {(panelMode === 'create' ? canAdd : canEdit) ? (
                      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        <Save size={14} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                      ) : null}
                    </div>
                  )}
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>
    </div>
  );
}
