import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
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

type PanelMode = 'create' | 'edit' | 'view';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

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

export default function AccountBudgetPage() {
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
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AccountBudgetDetail | null>(null);
  const pageSize = 50;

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

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null;
    if (state?.openCreate) {
      setEditing(null);
      setPanelMode('create');
      setPanelOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: AccountBudgetRecord) => {
    try {
      const detail = await accountBudgetApi.get(record.budgetId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account budget.'
      );
    }
  };

  const openView = async (record: AccountBudgetRecord) => {
    try {
      const detail = await accountBudgetApi.get(record.budgetId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account budget.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: AccountBudgetRecord) => {
    const action = record.status === 'Closed' ? 'reactivate' : 'close';
    if (
      !window.confirm(
        `${action === 'close' ? 'Close' : 'Reactivate'} budget "${record.budgetName}"?`
      )
    ) {
      return;
    }
    try {
      await accountBudgetApi.toggleStatus(record.budgetId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} budget.`
      );
    }
  };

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

  const initialValues = useMemo(() => {
    if (editing) return toForm(editing);
    const form = emptyAccountBudgetForm();
    form.allocations = buildDefaultAllocations('Monthly', 0);
    if (financialYears[0]) form.financialYearId = String(financialYears[0].financialYearId);
    return form;
  }, [editing, financialYears]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Account Budget'
      : panelMode === 'edit'
        ? 'Edit Account Budget'
        : 'Add Account Budget';

  const summaryCards = useMemo(
    () => [
      { label: 'Total Budget', value: money(summary.totalBudget) },
      { label: 'Actual Utilized', value: money(summary.actualUtilized) },
      { label: 'Available Budget', value: money(summary.availableBudget) },
      { label: 'Budget Exceeded', value: String(summary.budgetExceeded) },
    ],
    [summary]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Account Budgets</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage financial-year-wise ledger budgets
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Account Budget"
            aria-label="Add Account Budget"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="row g-3 mb-3">
        {summaryCards.map((card) => (
          <div className="col-md-3" key={card.label}>
            <div className="role-table-wrap p-3 h-100">
              <div className="text-muted small">{card.label}</div>
              <div className="fs-4 fw-semibold">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Code or name..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Financial Year</label>
            <select
              className="form-select"
              value={filterFy}
              onChange={(event) => setFilterFy(event.target.value)}
            >
              <option value="">All</option>
              {financialYears.map((item) => (
                <option key={item.financialYearId} value={item.financialYearId}>
                  {item.yearName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Account Group</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All</option>
              {accountGroups.map((item) => (
                <option key={item.groupId} value={item.groupId}>
                  {item.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Ledger Account</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Cost Center</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Budget Period</label>
            <select
              className="form-select"
              value={filterPeriod}
              onChange={(event) => setFilterPeriod(event.target.value)}
            >
              <option value="">All</option>
              {BUDGET_PERIODS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {BUDGET_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Exceeded</label>
            <select
              className="form-select"
              value={filterExceeded}
              onChange={(event) => setFilterExceeded(event.target.value)}
            >
              <option value="">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          <div className="col-md-3 d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Budget Code</th>
                <th>Budget Name</th>
                <th>Financial Year</th>
                <th>Account</th>
                <th>Account Group</th>
                <th>Branch</th>
                <th>Period</th>
                <th>Budget Amount</th>
                <th>Actual Amount</th>
                <th>Available Amount</th>
                <th>Utilization</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    No account budgets found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.budgetId}>
                    <td>{record.budgetCode}</td>
                    <td>{record.budgetName}</td>
                    <td>{record.financialYearName ?? '-'}</td>
                    <td>
                      {record.ledgerAccountCode
                        ? `${record.ledgerAccountCode} — ${record.ledgerAccountName}`
                        : (record.ledgerAccountName ?? '-')}
                    </td>
                    <td>{record.accountGroupName ?? '-'}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>{record.budgetPeriod}</td>
                    <td>{money(record.annualBudgetAmount)}</td>
                    <td>{money(record.actualUtilized)}</td>
                    <td>{money(record.availableAmount)}</td>
                    <td>
                      <span className={record.isExceeded ? 'text-danger' : ''}>
                        {record.utilizationPercent.toFixed(1)}%
                      </span>
                    </td>
                    <td>{record.status}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => void openView(record)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          disabled={record.status === 'Closed'}
                          onClick={() => void openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title={record.status === 'Closed' ? 'Reactivate' : 'Deactivate'}
                          onClick={() => void handleToggleStatus(record)}
                        >
                          <Power size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="d-flex justify-content-between align-items-center p-3 border-top">
          <span className="text-muted small">
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prev
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <div
        className={`offcanvas offcanvas-end branch-offcanvas ${panelOpen ? 'show' : ''}`}
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
        tabIndex={-1}
      >
        <div className="offcanvas-header border-bottom">
          <div>
            <h5 className="offcanvas-title mb-0 d-flex align-items-center gap-2">
              <Wallet size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Account, Amount Allocation, Approval
            </small>
          </div>
          <button type="button" className="btn-close" onClick={closePanel} aria-label="Close" />
        </div>

        <div className="offcanvas-body">
          {panelMode === 'view' && editing?.monitoring ? (
            <div className="role-table-wrap p-3 mb-3">
              <h6 className="mb-3">Budget Monitoring</h6>
              <div className="row g-3">
                <div className="col-md-3">
                  <div className="text-muted small">Annual budget</div>
                  <div className="fs-5 fw-semibold">
                    {money(editing.monitoring.annualBudget)}
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-muted small">Actual utilized</div>
                  <div className="fs-5 fw-semibold">
                    {money(editing.monitoring.actualUtilized)}
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-muted small">Available budget</div>
                  <div className="fs-5 fw-semibold">
                    {money(editing.monitoring.availableBudget)}
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-muted small">Utilization</div>
                  <div className="fs-5 fw-semibold">
                    {editing.monitoring.utilizationPercent.toFixed(1)}% utilized
                  </div>
                  <div className="text-muted small">
                    {editing.monitoring.remainingPercent.toFixed(1)}% remaining
                  </div>
                </div>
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
                closePanel();
                await loadRecords();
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

                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Period</th>
                            {values.allocationMethod === 'Percentage Based' ? (
                              <th>%</th>
                            ) : null}
                            <th>Budget Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {values.allocations.map((item, index) => (
                            <tr key={item.periodKey}>
                              <td>{item.periodLabel}</td>
                              {values.allocationMethod === 'Percentage Based' ? (
                                <td style={{ maxWidth: 100 }}>
                                  <Field
                                    name={`allocations.${index}.allocationPercentage`}
                                    type="number"
                                    className="form-control form-control-sm"
                                    disabled={readOnly}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                      const pct = Number(event.target.value || 0);
                                      void setFieldValue(
                                        `allocations.${index}.allocationPercentage`,
                                        event.target.value
                                      );
                                      void setFieldValue(
                                        `allocations.${index}.budgetAmount`,
                                        String(
                                          Math.round(((annual * pct) / 100) * 100) / 100
                                        )
                                      );
                                    }}
                                  />
                                </td>
                              ) : null}
                              <td style={{ maxWidth: 160 }}>
                                <Field
                                  name={`allocations.${index}.budgetAmount`}
                                  type="number"
                                  className="form-control form-control-sm"
                                  disabled={
                                    readOnly ||
                                    values.allocationMethod === 'Equal Distribution'
                                  }
                                />
                              </td>
                            </tr>
                          ))}
                          <tr>
                            <td className="fw-semibold">Total</td>
                            {values.allocationMethod === 'Percentage Based' ? (
                              <td />
                            ) : null}
                            <td className="fw-semibold">{money(allocationTotal)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <small className="text-muted">
                      Monthly/period allocation total must equal the annual budget amount.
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

                  {panelMode !== 'view' ? (
                    <div className="d-flex justify-content-end gap-2 mt-4">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={closePanel}
                      >
                        <X size={14} className="me-1" />
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        <Save size={14} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  ) : (
                    <div className="d-flex justify-content-end gap-2 mt-4">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={closePanel}
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={editing?.status === 'Closed'}
                        onClick={() => setPanelMode('edit')}
                      >
                        <Pencil size={14} className="me-1" />
                        Edit
                      </button>
                    </div>
                  )}
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>
      {panelOpen ? <div className="offcanvas-backdrop fade show" onClick={closePanel} /> : null}
    </div>
  );
}
