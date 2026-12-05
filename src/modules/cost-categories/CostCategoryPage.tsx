import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Tags,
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  BUDGET_PERIODS,
  CATEGORY_TYPES,
  COST_NATURES,
  costCategoryApi,
  emptyCostCategoryForm,
  type CostCategoryDetail,
  type CostCategoryFormValues,
  type CostCategoryRecord,
  type CostCenterOption,
} from '../../services/costCategoryService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  categoryName: Yup.string().trim().required('Category name is required'),
  categoryType: Yup.string().required('Category type is required'),
  costNature: Yup.string().required('Cost nature is required'),
  expenseAccountGroupId: Yup.string().required('Expense account group is required'),
  expenseLedgerAccountId: Yup.string().required('Expense ledger account is required'),
  status: Yup.string().required('Status is required'),
  branchIds: Yup.array().min(1, 'Select at least one branch'),
  budgetPeriod: Yup.string().when('budgetApplicable', {
    is: true,
    then: (s) => s.required('Budget period is required'),
    otherwise: (s) => s.nullable(),
  }),
});

type PanelMode = 'create' | 'edit' | 'view';

const toForm = (detail: CostCategoryDetail): CostCategoryFormValues => ({
  ...emptyCostCategoryForm(),
  categoryCode: detail.categoryCode,
  categoryName: detail.categoryName,
  shortName: detail.shortName ?? '',
  parentCategoryId: detail.parentCategoryId ? String(detail.parentCategoryId) : '',
  categoryType: detail.categoryType,
  costNature: detail.costNature,
  description: detail.description ?? '',
  status: detail.status,
  expenseAccountGroupId: String(detail.expenseAccountGroupId),
  expenseLedgerAccountId: String(detail.expenseLedgerAccountId),
  defaultCostCenterId: detail.defaultCostCenterId ? String(detail.defaultCostCenterId) : '',
  defaultBranchId: detail.defaultBranchId ? String(detail.defaultBranchId) : '',
  gstApplicable: detail.gstApplicable,
  inputTaxCreditApplicable: detail.inputTaxCreditApplicable,
  tdsApplicable: detail.tdsApplicable,
  requireVoucherApproval: detail.requireVoucherApproval,
  budgetApplicable: detail.budgetApplicable,
  budgetPeriod: detail.budgetPeriod ?? '',
  defaultBudgetAmount:
    detail.defaultBudgetAmount === null ? '' : String(detail.defaultBudgetAmount),
  allowBudgetExceed: detail.allowBudgetExceed,
  budgetExceedLimitPercent:
    detail.budgetExceedLimitPercent === null ? '' : String(detail.budgetExceedLimitPercent),
  approvalRequired: detail.approvalRequired,
  approvalLimit: detail.approvalLimit === null ? '' : String(detail.approvalLimit),
  requireSupportingDocument: detail.requireSupportingDocument,
  requireRemarks: detail.requireRemarks,
  branchIds: detail.branchIds.map(String),
  departmentIds: detail.departmentIds.map(String),
  costCenterIds: detail.costCenterIds.map(String),
  branchWiseBudget: detail.branchWiseBudget,
  allowCentralOfficeUsage: detail.allowCentralOfficeUsage,
});

const buildPayload = (values: CostCategoryFormValues) => ({
  categoryCode: values.categoryCode.trim() || null,
  categoryName: values.categoryName.trim(),
  shortName: values.shortName.trim() || null,
  parentCategoryId: values.parentCategoryId ? Number(values.parentCategoryId) : null,
  categoryType: values.categoryType,
  costNature: values.costNature,
  description: values.description.trim() || null,
  status: values.status,
  expenseAccountGroupId: Number(values.expenseAccountGroupId),
  expenseLedgerAccountId: Number(values.expenseLedgerAccountId),
  defaultCostCenterId: values.defaultCostCenterId ? Number(values.defaultCostCenterId) : null,
  defaultBranchId: values.defaultBranchId ? Number(values.defaultBranchId) : null,
  gstApplicable: values.gstApplicable,
  inputTaxCreditApplicable: values.inputTaxCreditApplicable,
  tdsApplicable: values.tdsApplicable,
  requireVoucherApproval: values.requireVoucherApproval,
  budgetApplicable: values.budgetApplicable,
  budgetPeriod: values.budgetPeriod || null,
  defaultBudgetAmount: values.defaultBudgetAmount ? Number(values.defaultBudgetAmount) : null,
  allowBudgetExceed: values.allowBudgetExceed,
  budgetExceedLimitPercent: values.budgetExceedLimitPercent
    ? Number(values.budgetExceedLimitPercent)
    : null,
  approvalRequired: values.approvalRequired,
  approvalLimit: values.approvalLimit ? Number(values.approvalLimit) : null,
  requireSupportingDocument: values.requireSupportingDocument,
  requireRemarks: values.requireRemarks,
  branchIds: values.branchIds.map(Number),
  departmentIds: values.departmentIds.map(Number),
  costCenterIds: values.costCenterIds.map(Number),
  branchWiseBudget: values.branchWiseBudget,
  allowCentralOfficeUsage: values.allowCentralOfficeUsage,
});

export default function CostCategoryPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<CostCategoryRecord[]>([]);
  const [allCategories, setAllCategories] = useState<CostCategoryRecord[]>([]);
  const [expenseGroups, setExpenseGroups] = useState<AccountGroupRecord[]>([]);
  const [ledgers, setLedgers] = useState<AccountListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenterOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterCategoryType, setFilterCategoryType] = useState('');
  const [filterCostNature, setFilterCostNature] = useState('');
  const [filterParentId, setFilterParentId] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterCostCenterId, setFilterCostCenterId] = useState('');
  const [filterBudget, setFilterBudget] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    categoryType: '',
    costNature: '',
    parentId: '',
    branchId: '',
    costCenterId: '',
    budget: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<CostCategoryDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await costCategoryApi.list({
        page,
        pageSize,
        search: query || undefined,
        categoryType: appliedFilters.categoryType || undefined,
        costNature: appliedFilters.costNature || undefined,
        parentCategoryId: appliedFilters.parentId ? Number(appliedFilters.parentId) : undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        costCenterId: appliedFilters.costCenterId
          ? Number(appliedFilters.costCenterId)
          : undefined,
        budgetApplicable: appliedFilters.budget || undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cost categories.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [categoryResult, groupResult, accountResult, branchResult, deptResult, ccResult] =
        await Promise.all([
          costCategoryApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          branchApi.list({ page: 1, pageSize: 100 }),
          departmentApi.list({ page: 1, pageSize: 100, status: 'Active' }),
          costCategoryApi.costCenters(),
        ]);
      setAllCategories(categoryResult.data);
      setExpenseGroups(
        groupResult.data.filter(
          (group) =>
            group.primaryGroup === 'Expenses' ||
            group.groupNature === 'Expense' ||
            group.accountType.toLowerCase().includes('expense')
        )
      );
      setLedgers(accountResult.data);
      setBranches(branchResult.data);
      setDepartments(deptResult.data);
      setCostCenters(ccResult);
    } catch {
      setAllCategories([]);
      setExpenseGroups([]);
      setLedgers([]);
      setBranches([]);
      setDepartments([]);
      setCostCenters([]);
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
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: CostCategoryRecord) => {
    try {
      const detail = await costCategoryApi.get(record.categoryId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cost category.'
      );
    }
  };

  const openView = async (record: CostCategoryRecord) => {
    try {
      const detail = await costCategoryApi.get(record.categoryId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cost category.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: CostCategoryRecord) => {
    if (record.status === 'Inactive' || record.isSystemCategory) return;
    if (!window.confirm(`Deactivate cost category "${record.categoryName}"?`)) return;
    try {
      await costCategoryApi.deactivate(record.categoryId);
      await loadRecords();
      await loadLookups();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate cost category.'
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      categoryType: filterCategoryType,
      costNature: filterCostNature,
      parentId: filterParentId,
      branchId: filterBranchId,
      costCenterId: filterCostCenterId,
      budget: filterBudget,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterCategoryType('');
    setFilterCostNature('');
    setFilterParentId('');
    setFilterBranchId('');
    setFilterCostCenterId('');
    setFilterBudget('');
    setFilterStatus('');
    setAppliedFilters({
      categoryType: '',
      costNature: '',
      parentId: '',
      branchId: '',
      costCenterId: '',
      budget: '',
      status: '',
    });
    setPage(1);
  };

  const parentOptions = useMemo(() => allCategories, [allCategories]);
  const initialValues = editing ? toForm(editing) : emptyCostCategoryForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Cost Category'
      : panelMode === 'edit'
        ? 'Edit Cost Category'
        : 'Add Cost Category';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Cost Categories</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Expense categories, budget controls and branch mapping
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Cost Category"
            aria-label="Add Cost Category"
          >
            <Plus size={18} />
          </button>
        </div>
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
                placeholder="Code, name..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Category Type</label>
            <select
              className="form-select"
              value={filterCategoryType}
              onChange={(event) => setFilterCategoryType(event.target.value)}
            >
              <option value="">All</option>
              {CATEGORY_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Cost Nature</label>
            <select
              className="form-select"
              value={filterCostNature}
              onChange={(event) => setFilterCostNature(event.target.value)}
            >
              <option value="">All</option>
              {COST_NATURES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Parent Category</label>
            <select
              className="form-select"
              value={filterParentId}
              onChange={(event) => setFilterParentId(event.target.value)}
            >
              <option value="">All</option>
              {parentOptions.map((item) => (
                <option key={item.categoryId} value={item.categoryId}>
                  {item.categoryName}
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
              {branches.map((branch) => (
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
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
            <label className="form-label small mb-1">Budget Applicable</label>
            <select
              className="form-select"
              value={filterBudget}
              onChange={(event) => setFilterBudget(event.target.value)}
            >
              <option value="">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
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
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="col-md-2 d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Category Code</th>
                <th>Category Name</th>
                <th>Parent Category</th>
                <th>Category Type</th>
                <th>Cost Nature</th>
                <th>Expense Account</th>
                <th>Cost Center</th>
                <th>Budget</th>
                <th>Branch</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No cost categories found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.categoryId}>
                    <td>
                      {record.categoryCode}
                      {record.isSystemCategory ? (
                        <span className="badge text-bg-secondary ms-1">System</span>
                      ) : null}
                    </td>
                    <td>{record.categoryName}</td>
                    <td>{record.parentCategoryName ?? '-'}</td>
                    <td>{record.categoryType}</td>
                    <td>{record.costNature}</td>
                    <td>
                      {record.expenseLedgerAccountCode
                        ? `${record.expenseLedgerAccountCode} — ${record.expenseLedgerAccountName}`
                        : (record.expenseLedgerAccountName ?? '-')}
                    </td>
                    <td>{record.defaultCostCenterName ?? '-'}</td>
                    <td>{record.budgetApplicable ? 'Yes' : 'No'}</td>
                    <td>{record.branchNames ?? record.branchCount}</td>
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
                          onClick={() => void openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Deactivate"
                          disabled={record.status === 'Inactive' || record.isSystemCategory}
                          onClick={() => void handleDeactivate(record)}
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
              <Tags size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Accounting, Budget & Control, Branch Mapping
            </small>
          </div>
          <button type="button" className="btn-close" onClick={closePanel} aria-label="Close" />
        </div>

        <div className="offcanvas-body">
          <Formik
            initialValues={initialValues}
            enableReinitialize
            validationSchema={schema}
            onSubmit={async (values, helpers) => {
              if (panelMode === 'view') return;
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await costCategoryApi.update(editing.categoryId, {
                    ...payload,
                    isSystemCategory: editing.isSystemCategory,
                  });
                } else {
                  await costCategoryApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
                await loadLookups();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save cost category.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const filteredLedgers = values.expenseAccountGroupId
                ? ledgers.filter(
                    (ledger) =>
                      String(ledger.accountGroupId) === values.expenseAccountGroupId
                  )
                : [];
              const readOnly = panelMode === 'view';
              const systemLocked = Boolean(editing?.isSystemCategory);

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Category Code <span className="req">*</span>
                        </label>
                        <Field
                          name="categoryCode"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Category Name <span className="req">*</span>
                        </label>
                        <Field
                          name="categoryName"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                        />
                        <ErrorMessage
                          name="categoryName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Short Name</label>
                        <Field name="shortName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Parent Category</label>
                        <Field
                          as="select"
                          name="parentCategoryId"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                        >
                          <option value="">None</option>
                          {parentOptions
                            .filter(
                              (item) => !editing || item.categoryId !== editing.categoryId
                            )
                            .map((item) => (
                              <option key={item.categoryId} value={item.categoryId}>
                                {item.categoryCode} — {item.categoryName}
                              </option>
                            ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Category Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="categoryType"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                        >
                          {CATEGORY_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Cost Nature <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="costNature"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                        >
                          {COST_NATURES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Status <span className="req">*</span>
                        </label>
                        <Field as="select" name="status" className="form-select" disabled={readOnly}>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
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
                    <h6 className="branch-form-section-title">B. Accounting Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Expense Account Group <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="expenseAccountGroupId"
                          className="form-select"
                          disabled={readOnly}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            await setFieldValue('expenseAccountGroupId', event.target.value);
                            await setFieldValue('expenseLedgerAccountId', '');
                          }}
                        >
                          <option value="">Select</option>
                          {expenseGroups.map((group) => (
                            <option key={group.groupId} value={group.groupId}>
                              {group.groupCode} — {group.groupName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="expenseAccountGroupId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Expense Ledger Account <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="expenseLedgerAccountId"
                          className="form-select"
                          disabled={readOnly || !values.expenseAccountGroupId}
                        >
                          <option value="">Select</option>
                          {filteredLedgers.map((ledger) => (
                            <option key={ledger.accountId} value={ledger.accountId}>
                              {ledger.accountCode} — {ledger.accountName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="expenseLedgerAccountId"
                          component="div"
                          className="text-danger small"
                        />
                        <small className="text-muted">
                          Shows ledgers under the selected expense group only
                        </small>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Cost Center</label>
                        <Field
                          as="select"
                          name="defaultCostCenterId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {costCenters.map((item) => (
                            <option key={item.costCenterId} value={item.costCenterId}>
                              {item.costCenterCode} — {item.costCenterName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Branch</label>
                        <Field
                          as="select"
                          name="defaultBranchId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4" />
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="gstApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">GST Applicable</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="inputTaxCreditApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Input Tax Credit Applicable</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="tdsApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">TDS Applicable</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="requireVoucherApproval"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Require Voucher Approval</label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Budget & Control Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="budgetApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Budget Applicable</label>
                        </div>
                      </div>
                      {values.budgetApplicable ? (
                        <>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">Budget Period</label>
                            <Field
                              as="select"
                              name="budgetPeriod"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Select</option>
                              {BUDGET_PERIODS.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </Field>
                            <ErrorMessage
                              name="budgetPeriod"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Default Budget Amount
                            </label>
                            <Field
                              name="defaultBudgetAmount"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                        </>
                      ) : null}
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="allowBudgetExceed"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Allow Budget Exceed</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Budget Exceed Limit (%)
                        </label>
                        <Field
                          name="budgetExceedLimitPercent"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="approvalRequired"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Approval Required</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Approval Limit</label>
                        <Field name="approvalLimit" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="requireSupportingDocument"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Require Supporting Document</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="requireRemarks"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Require Remarks</label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Branch & Department Mapping</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Applicable Branches <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          multiple
                          name="branchIds"
                          className="form-select"
                          disabled={readOnly}
                          value={values.branchIds}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            await setFieldValue('branchIds', selected);
                            if (
                              values.defaultBranchId &&
                              !selected.includes(values.defaultBranchId)
                            ) {
                              await setFieldValue('defaultBranchId', selected[0] ?? '');
                            }
                          }}
                        >
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchCode} — {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="branchIds" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Applicable Departments
                        </label>
                        <Field
                          as="select"
                          multiple
                          name="departmentIds"
                          className="form-select"
                          disabled={readOnly}
                          value={values.departmentIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('departmentIds', selected);
                          }}
                        >
                          {departments.map((dept) => (
                            <option key={dept.departmentId} value={dept.departmentId}>
                              {dept.departmentCode} — {dept.departmentName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Applicable Cost Centers
                        </label>
                        <Field
                          as="select"
                          multiple
                          name="costCenterIds"
                          className="form-select"
                          disabled={readOnly}
                          value={values.costCenterIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('costCenterIds', selected);
                          }}
                        >
                          {costCenters.map((item) => (
                            <option key={item.costCenterId} value={item.costCenterId}>
                              {item.costCenterCode} — {item.costCenterName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="branchWiseBudget"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Branch-wise Budget</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="allowCentralOfficeUsage"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Allow Central Office Usage</label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {panelMode !== 'view' ? (
                    <div className="d-flex justify-content-end gap-2 mt-3">
                      <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                        <X size={16} className="me-1" />
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        <Save size={16} className="me-1" />
                        {isSubmitting ? 'Saving...' : 'Save Cost Category'}
                      </button>
                    </div>
                  ) : (
                    <div className="d-flex justify-content-end mt-3">
                      <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                        Close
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
