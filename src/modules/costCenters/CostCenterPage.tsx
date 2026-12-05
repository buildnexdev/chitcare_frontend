import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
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
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import {
  BUDGET_PERIODS,
  COMPANIES,
  COST_CENTER_NATURES,
  COST_CENTER_TYPES,
  costCenterApi,
  emptyCostCenterForm,
  type CostCenterDetail,
  type CostCenterFormValues,
  type CostCenterRecord,
} from '../../services/costCenterService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  costCenterName: Yup.string().trim().required('Cost center name is required'),
  costCenterType: Yup.string().required('Cost center type is required'),
  companyName: Yup.string().required('Company is required'),
  effectiveFrom: Yup.string().required('Effective from is required'),
  costCenterNature: Yup.string().required('Cost center nature is required'),
  status: Yup.string().required('Status is required'),
  branchId: Yup.string().when('costCenterType', {
    is: 'Branch',
    then: (s) => s.required('Branch is required for Branch type'),
    otherwise: (s) => s.nullable(),
  }),
  departmentId: Yup.string().when('costCenterType', {
    is: 'Department',
    then: (s) => s.required('Department is required for Department type'),
    otherwise: (s) => s.nullable(),
  }),
  budgetPeriod: Yup.string().when('budgetApplicable', {
    is: true,
    then: (s) => s.required('Budget period is required'),
    otherwise: (s) => s.nullable(),
  }),
  budgetAmount: Yup.string().when('budgetApplicable', {
    is: true,
    then: (s) => s.required('Budget amount is required'),
    otherwise: (s) => s.nullable(),
  }),
});

type PanelMode = 'create' | 'edit';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const toForm = (detail: CostCenterDetail | CostCenterRecord): CostCenterFormValues => ({
  ...emptyCostCenterForm(),
  costCenterCode: detail.costCenterCode,
  costCenterName: detail.costCenterName,
  shortName: detail.shortName ?? '',
  costCenterType: detail.costCenterType,
  parentCostCenterId: detail.parentCostCenterId ? String(detail.parentCostCenterId) : '',
  description: detail.description ?? '',
  effectiveFrom: detail.effectiveFrom ?? '',
  effectiveTo: detail.effectiveTo ?? '',
  status: detail.status,
  companyName: detail.companyName ?? 'Chit Care',
  branchId: detail.branchId ? String(detail.branchId) : '',
  departmentId: detail.departmentId ? String(detail.departmentId) : '',
  reportingManagerId: detail.reportingManagerId ? String(detail.reportingManagerId) : '',
  responsiblePersonId: detail.responsiblePersonId ? String(detail.responsiblePersonId) : '',
  costCenterNature: detail.costCenterNature,
  defaultAccountGroupId: detail.defaultAccountGroupId ? String(detail.defaultAccountGroupId) : '',
  defaultAccountId: detail.defaultAccountId ? String(detail.defaultAccountId) : '',
  costCategoryApplicable: detail.costCategoryApplicable,
  budgetApplicable: detail.budgetApplicable,
  budgetPeriod: detail.budgetPeriod ?? '',
  budgetAmount: detail.budgetAmount === null ? '' : String(detail.budgetAmount),
  allowBudgetExceed: detail.allowBudgetExceed,
  budgetExceedLimitPercent:
    detail.budgetExceedLimitPercent === null ? '' : String(detail.budgetExceedLimitPercent),
  allowTransactionPosting: detail.allowTransactionPosting,
  requireApproval: detail.requireApproval,
  requireRemarks: detail.requireRemarks,
  requireSupportingDocuments: detail.requireSupportingDocuments,
  includeInMisReports: detail.includeInMisReports,
  displayOrder: detail.displayOrder === null ? '' : String(detail.displayOrder),
});

const buildPayload = (values: CostCenterFormValues) => ({
  costCenterCode: values.costCenterCode.trim() || null,
  costCenterName: values.costCenterName.trim(),
  shortName: values.shortName.trim() || null,
  costCenterType: values.costCenterType,
  parentCostCenterId: values.parentCostCenterId ? Number(values.parentCostCenterId) : null,
  description: values.description.trim() || null,
  effectiveFrom: values.effectiveFrom || null,
  effectiveTo: values.effectiveTo || null,
  status: values.status,
  companyName: values.companyName,
  branchId: values.branchId ? Number(values.branchId) : null,
  departmentId: values.departmentId ? Number(values.departmentId) : null,
  reportingManagerId: values.reportingManagerId ? Number(values.reportingManagerId) : null,
  responsiblePersonId: values.responsiblePersonId ? Number(values.responsiblePersonId) : null,
  costCenterNature: values.costCenterNature,
  defaultAccountGroupId: values.defaultAccountGroupId
    ? Number(values.defaultAccountGroupId)
    : null,
  defaultAccountId: values.defaultAccountId ? Number(values.defaultAccountId) : null,
  costCategoryApplicable: values.costCategoryApplicable,
  budgetApplicable: values.budgetApplicable,
  budgetPeriod: values.budgetPeriod || null,
  budgetAmount: values.budgetAmount ? Number(values.budgetAmount) : null,
  allowBudgetExceed: values.allowBudgetExceed,
  budgetExceedLimitPercent: values.budgetExceedLimitPercent
    ? Number(values.budgetExceedLimitPercent)
    : null,
  allowTransactionPosting: values.allowTransactionPosting,
  requireApproval: values.requireApproval,
  requireRemarks: values.requireRemarks,
  requireSupportingDocuments: values.requireSupportingDocuments,
  includeInMisReports: values.includeInMisReports,
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
});

export default function CostCenterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<CostCenterRecord[]>([]);
  const [allCenters, setAllCenters] = useState<CostCenterRecord[]>([]);
  const [accountGroups, setAccountGroups] = useState<AccountGroupRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [staff, setStaff] = useState<BranchManager[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterParentId, setFilterParentId] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterDepartmentId, setFilterDepartmentId] = useState('');
  const [filterResponsibleId, setFilterResponsibleId] = useState('');
  const [filterBudget, setFilterBudget] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    type: '',
    parentId: '',
    branchId: '',
    departmentId: '',
    responsibleId: '',
    budget: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<CostCenterDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await costCenterApi.list({
        page,
        pageSize,
        search: query || undefined,
        costCenterType: appliedFilters.type || undefined,
        parentCostCenterId: appliedFilters.parentId
          ? Number(appliedFilters.parentId)
          : undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        departmentId: appliedFilters.departmentId
          ? Number(appliedFilters.departmentId)
          : undefined,
        responsiblePersonId: appliedFilters.responsibleId
          ? Number(appliedFilters.responsibleId)
          : undefined,
        budgetApplicable: appliedFilters.budget || undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cost centers.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [centerResult, groupResult, accountResult, branchResult, deptResult, staffResult] =
        await Promise.all([
          costCenterApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          branchApi.list({ page: 1, pageSize: 100 }),
          departmentApi.list({ page: 1, pageSize: 200 }),
          branchApi.managers(),
        ]);
      setAllCenters(centerResult.data);
      setAccountGroups(groupResult.data);
      setAccounts(accountResult.data);
      setBranches(branchResult.data);
      setDepartments(deptResult.data);
      setStaff(staffResult.data);
    } catch {
      // Lookups are best-effort; list still works.
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    const state = location.state as { openCreate?: boolean; openEditId?: number } | null;
    if (state?.openCreate) {
      setEditing(null);
      setPanelMode('create');
      setPanelOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
      return;
    }
    if (state?.openEditId) {
      const editId = Number(state.openEditId);
      navigate(location.pathname, { replace: true, state: {} });
      void costCenterApi
        .get(editId)
        .then((detail) => {
          setEditing(detail);
          setPanelMode('edit');
          setPanelOpen(true);
        })
        .catch((err: unknown) => {
          setError(
            ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
              'Unable to load cost center.'
          );
        });
    }
  }, [location, navigate]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: CostCenterRecord) => {
    try {
      const detail = await costCenterApi.get(record.costCenterId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cost center.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: CostCenterRecord) => {
    const action = record.status === 'Active' ? 'deactivate' : 'activate';
    if (!window.confirm(`${action === 'deactivate' ? 'Deactivate' : 'Activate'} cost center "${record.costCenterName}"?`)) {
      return;
    }
    try {
      await costCenterApi.toggleStatus(record.costCenterId);
      await loadRecords();
      await loadLookups();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} cost center.`
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      type: filterType,
      parentId: filterParentId,
      branchId: filterBranchId,
      departmentId: filterDepartmentId,
      responsibleId: filterResponsibleId,
      budget: filterBudget,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterType('');
    setFilterParentId('');
    setFilterBranchId('');
    setFilterDepartmentId('');
    setFilterResponsibleId('');
    setFilterBudget('');
    setFilterStatus('');
    setAppliedFilters({
      type: '',
      parentId: '',
      branchId: '',
      departmentId: '',
      responsibleId: '',
      budget: '',
      status: '',
    });
    setPage(1);
  };

  const parentOptions = useMemo(() => allCenters, [allCenters]);
  const initialValues = editing ? toForm(editing) : emptyCostCenterForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle = panelMode === 'edit' ? 'Edit Cost Center' : 'Add Cost Center';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Cost Centers</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Hierarchy, org mapping, budget and operational controls
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Cost Center"
            aria-label="Add Cost Center"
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
                placeholder="Code, name, branch..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Cost Center Type</label>
            <select
              className="form-select"
              value={filterType}
              onChange={(event) => setFilterType(event.target.value)}
            >
              <option value="">All</option>
              {COST_CENTER_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Parent Cost Center</label>
            <select
              className="form-select"
              value={filterParentId}
              onChange={(event) => setFilterParentId(event.target.value)}
            >
              <option value="">All</option>
              {parentOptions.map((item) => (
                <option key={item.costCenterId} value={item.costCenterId}>
                  {item.costCenterName}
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
            <label className="form-label small mb-1">Department</label>
            <select
              className="form-select"
              value={filterDepartmentId}
              onChange={(event) => setFilterDepartmentId(event.target.value)}
            >
              <option value="">All</option>
              {departments.map((item) => (
                <option key={item.departmentId} value={item.departmentId}>
                  {item.departmentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Responsible Person</label>
            <select
              className="form-select"
              value={filterResponsibleId}
              onChange={(event) => setFilterResponsibleId(event.target.value)}
            >
              <option value="">All</option>
              {staff.map((item) => (
                <option key={item.userID} value={item.userID}>
                  {item.fullName}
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
          <div className="col-md-2">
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
                <th>Cost Center Code</th>
                <th>Cost Center Name</th>
                <th>Type</th>
                <th>Parent</th>
                <th>Branch</th>
                <th>Department</th>
                <th>Responsible Person</th>
                <th>Budget Amount</th>
                <th>Actual Expense</th>
                <th>Budget Balance</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    No cost centers found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.costCenterId}>
                    <td>
                      {record.costCenterCode}
                      {record.isSystemCostCenter ? (
                        <span className="badge text-bg-secondary ms-1">System</span>
                      ) : null}
                    </td>
                    <td>{record.costCenterName}</td>
                    <td>{record.costCenterType}</td>
                    <td>{record.parentCostCenterName ?? '-'}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>{record.departmentName ?? '-'}</td>
                    <td>{record.responsiblePersonName ?? '-'}</td>
                    <td>{money(record.budgetAmount)}</td>
                    <td>{money(record.actualExpense)}</td>
                    <td>{money(record.budgetBalance)}</td>
                    <td>{record.status}</td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() =>
                            navigate(`/masters/cost-centers/${record.costCenterId}/view`)
                          }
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
                          title={record.status === 'Active' ? 'Deactivate' : 'Activate'}
                          disabled={record.status === 'Active' && record.isSystemCostCenter}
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
              <Building2 size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Organization, Financial, Operational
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
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await costCenterApi.update(editing.costCenterId, payload);
                } else {
                  await costCenterApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
                await loadLookups();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save cost center.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const filteredAccounts = values.defaultAccountGroupId
                ? accounts.filter(
                    (account) => String(account.accountGroupId) === values.defaultAccountGroupId
                  )
                : accounts;
              const filteredDepartments = values.branchId
                ? departments.filter((dept) => String(dept.branchId) === values.branchId)
                : departments;
              const systemLocked = Boolean(editing?.isSystemCostCenter);

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Cost Center Code <span className="req">*</span>
                        </label>
                        <Field
                          name="costCenterCode"
                          className="form-control"
                          disabled={systemLocked}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Cost Center Name <span className="req">*</span>
                        </label>
                        <Field
                          name="costCenterName"
                          className="form-control"
                          disabled={systemLocked}
                        />
                        <ErrorMessage
                          name="costCenterName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Short Name</label>
                        <Field name="shortName" className="form-control" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Cost Center Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="costCenterType"
                          className="form-select"
                          disabled={systemLocked}
                        >
                          {COST_CENTER_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="costCenterType"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Parent Cost Center</label>
                        <Field
                          as="select"
                          name="parentCostCenterId"
                          className="form-select"
                          disabled={systemLocked}
                        >
                          <option value="">None</option>
                          {parentOptions
                            .filter(
                              (item) => !editing || item.costCenterId !== editing.costCenterId
                            )
                            .map((item) => (
                              <option key={item.costCenterId} value={item.costCenterId}>
                                {item.costCenterCode} — {item.costCenterName}
                              </option>
                            ))}
                        </Field>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Description</label>
                        <Field as="textarea" name="description" className="form-control" rows={2} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Effective From <span className="req">*</span>
                        </label>
                        <Field name="effectiveFrom" type="date" className="form-control" />
                        <ErrorMessage
                          name="effectiveFrom"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Effective To</label>
                        <Field name="effectiveTo" type="date" className="form-control" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Status <span className="req">*</span>
                        </label>
                        <Field as="select" name="status" className="form-select">
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">B. Organization Mapping</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Company <span className="req">*</span>
                        </label>
                        <Field as="select" name="companyName" className="form-select">
                          {COMPANIES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="companyName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Branch
                          {values.costCenterType === 'Branch' ? (
                            <span className="req"> *</span>
                          ) : null}
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('branchId', event.target.value);
                            void setFieldValue('departmentId', '');
                          }}
                        >
                          <option value="">Select branch</option>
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
                          Department
                          {values.costCenterType === 'Department' ? (
                            <span className="req"> *</span>
                          ) : null}
                        </label>
                        <Field as="select" name="departmentId" className="form-select">
                          <option value="">Select department</option>
                          {filteredDepartments.map((item) => (
                            <option key={item.departmentId} value={item.departmentId}>
                              {item.departmentName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="departmentId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Reporting Manager</label>
                        <Field as="select" name="reportingManagerId" className="form-select">
                          <option value="">Select staff</option>
                          {staff.map((item) => (
                            <option key={item.userID} value={item.userID}>
                              {item.fullName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Responsible Person</label>
                        <Field as="select" name="responsiblePersonId" className="form-select">
                          <option value="">Select staff</option>
                          {staff.map((item) => (
                            <option key={item.userID} value={item.userID}>
                              {item.fullName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Parent Cost Center</label>
                        <Field
                          as="select"
                          name="parentCostCenterId"
                          className="form-select"
                          disabled={systemLocked}
                        >
                          <option value="">None</option>
                          {parentOptions
                            .filter(
                              (item) => !editing || item.costCenterId !== editing.costCenterId
                            )
                            .map((item) => (
                              <option key={item.costCenterId} value={item.costCenterId}>
                                {item.costCenterCode} — {item.costCenterName}
                              </option>
                            ))}
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Financial Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Cost Center Nature <span className="req">*</span>
                        </label>
                        <Field as="select" name="costCenterNature" className="form-select">
                          {COST_CENTER_NATURES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Account Group</label>
                        <Field
                          as="select"
                          name="defaultAccountGroupId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('defaultAccountGroupId', event.target.value);
                            void setFieldValue('defaultAccountId', '');
                          }}
                        >
                          <option value="">Select group</option>
                          {accountGroups.map((item) => (
                            <option key={item.groupId} value={item.groupId}>
                              {item.groupName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Account</label>
                        <Field as="select" name="defaultAccountId" className="form-select">
                          <option value="">Select account</option>
                          {filteredAccounts.map((item) => (
                            <option key={item.accountId} value={item.accountId}>
                              {item.accountCode} — {item.accountName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="costCategoryApplicable"
                            className="form-check-input"
                            id="costCategoryApplicable"
                          />
                          <label className="form-check-label" htmlFor="costCategoryApplicable">
                            Cost Category Applicable
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="budgetApplicable"
                            className="form-check-input"
                            id="budgetApplicable"
                          />
                          <label className="form-check-label" htmlFor="budgetApplicable">
                            Budget Applicable
                          </label>
                        </div>
                      </div>
                      {values.budgetApplicable ? (
                        <>
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              Budget Period <span className="req">*</span>
                            </label>
                            <Field as="select" name="budgetPeriod" className="form-select">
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
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              Budget Amount <span className="req">*</span>
                            </label>
                            <Field
                              name="budgetAmount"
                              type="number"
                              className="form-control"
                              min="0"
                              step="0.01"
                            />
                            <ErrorMessage
                              name="budgetAmount"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                        </>
                      ) : null}
                      <div className="col-md-4">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="allowBudgetExceed"
                            className="form-check-input"
                            id="allowBudgetExceed"
                          />
                          <label className="form-check-label" htmlFor="allowBudgetExceed">
                            Allow Budget Exceed
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Budget Exceed Limit (%)
                        </label>
                        <Field
                          name="budgetExceedLimitPercent"
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Operational Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="allowTransactionPosting"
                            className="form-check-input"
                            id="allowTransactionPosting"
                          />
                          <label className="form-check-label" htmlFor="allowTransactionPosting">
                            Allow Transaction Posting
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="requireApproval"
                            className="form-check-input"
                            id="requireApproval"
                          />
                          <label className="form-check-label" htmlFor="requireApproval">
                            Require Approval
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="requireRemarks"
                            className="form-check-input"
                            id="requireRemarks"
                          />
                          <label className="form-check-label" htmlFor="requireRemarks">
                            Require Remarks
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="requireSupportingDocuments"
                            className="form-check-input"
                            id="requireSupportingDocuments"
                          />
                          <label
                            className="form-check-label"
                            htmlFor="requireSupportingDocuments"
                          >
                            Require Supporting Documents
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="includeInMisReports"
                            className="form-check-input"
                            id="includeInMisReports"
                          />
                          <label className="form-check-label" htmlFor="includeInMisReports">
                            Include in MIS Reports
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Display Order</label>
                        <Field name="displayOrder" type="number" className="form-control" min="0" />
                      </div>
                    </div>
                  </div>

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
