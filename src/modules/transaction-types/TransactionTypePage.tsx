import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { roleApi, type RoleRecord } from '../../services/roleService';
import { standardNarrationApi, type StandardNarrationRecord } from '../../services/standardNarrationService';
import {
  APPROVAL_LEVELS,
  TRANSACTION_CATEGORIES,
  TRANSACTION_NATURES,
  VOUCHER_TYPES,
  emptyTransactionTypeForm,
  transactionTypeApi,
  type TransactionTypeDetail,
  type TransactionTypeFormValues,
  type TransactionTypeRecord,
  type TransactionTypeSummary,
} from '../../services/transactionTypeService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  transactionTypeName: Yup.string().trim().required('Transaction type name is required'),
  transactionCategory: Yup.string().required('Transaction category is required'),
  transactionNature: Yup.string().required('Transaction nature is required'),
  voucherType: Yup.string().required('Voucher type is required'),
  status: Yup.string().required('Status is required'),
  branchScope: Yup.string().required('Branch applicability is required'),
  branchIds: Yup.array().when('branchScope', {
    is: 'Selected Branches',
    then: (s) => s.min(1, 'Select at least one branch'),
    otherwise: (s) => s,
  }),
  approvalLevel: Yup.string().when('requireApproval', {
    is: true,
    then: (s) => s.required('Approval level is required'),
    otherwise: (s) => s.nullable(),
  }),
});

type PanelMode = 'create' | 'edit' | 'view';

const toForm = (
  detail: TransactionTypeDetail | TransactionTypeRecord
): TransactionTypeFormValues => ({
  ...emptyTransactionTypeForm(),
  transactionTypeCode: detail.transactionTypeCode,
  transactionTypeName: detail.transactionTypeName,
  shortName: detail.shortName ?? '',
  transactionCategory: detail.transactionCategory,
  transactionNature: detail.transactionNature,
  description: detail.description ?? '',
  status: detail.status,
  voucherType: detail.voucherType,
  defaultVoucherPrefix: detail.defaultVoucherPrefix ?? '',
  autoVoucherNumber: detail.autoVoucherNumber,
  allowManualVoucherNumber: detail.allowManualVoucherNumber,
  requireNarration: detail.requireNarration,
  defaultNarrationId: detail.defaultNarrationId ? String(detail.defaultNarrationId) : '',
  requireReferenceNumber: detail.requireReferenceNumber,
  requireAttachment: detail.requireAttachment,
  defaultDebitAccountId: detail.defaultDebitAccountId
    ? String(detail.defaultDebitAccountId)
    : '',
  defaultCreditAccountId: detail.defaultCreditAccountId
    ? String(detail.defaultCreditAccountId)
    : '',
  allowAccountOverride: detail.allowAccountOverride,
  requireCostCategory: detail.requireCostCategory,
  requireCostCenter: detail.requireCostCenter,
  requireBranch: detail.requireBranch,
  requireAgent: detail.requireAgent,
  requireMember: detail.requireMember,
  requireChitGroup: detail.requireChitGroup,
  allowBackdatedTransaction: detail.allowBackdatedTransaction,
  maximumBackdateDays:
    detail.maximumBackdateDays === null ? '' : String(detail.maximumBackdateDays),
  requireApproval: detail.requireApproval,
  approvalLevel: detail.approvalLevel ?? '',
  minimumTransactionAmount:
    detail.minimumTransactionAmount === null ? '' : String(detail.minimumTransactionAmount),
  maximumTransactionAmount:
    detail.maximumTransactionAmount === null ? '' : String(detail.maximumTransactionAmount),
  allowPartialPayment: detail.allowPartialPayment,
  allowMultipleAccounts: detail.allowMultipleAccounts,
  allowMultipleBranches: detail.allowMultipleBranches,
  allowReversal: detail.allowReversal,
  requireSupportingDocument: detail.requireSupportingDocument,
  branchScope: detail.branchScope,
  branchIds: detail.branchIds.map(String),
  roleIds: detail.roleIds.map(String),
  userIds: detail.userIds.map(String),
  displayOrder: detail.displayOrder === null ? '' : String(detail.displayOrder),
  effectiveFrom: detail.effectiveFrom ?? '',
  effectiveTo: detail.effectiveTo ?? '',
});

const buildPayload = (values: TransactionTypeFormValues) => ({
  transactionTypeCode: values.transactionTypeCode.trim() || null,
  transactionTypeName: values.transactionTypeName.trim(),
  shortName: values.shortName.trim() || null,
  transactionCategory: values.transactionCategory,
  transactionNature: values.transactionNature,
  description: values.description.trim() || null,
  status: values.status,
  voucherType: values.voucherType,
  defaultVoucherPrefix: values.defaultVoucherPrefix.trim() || null,
  autoVoucherNumber: values.autoVoucherNumber,
  allowManualVoucherNumber: values.allowManualVoucherNumber,
  requireNarration: values.requireNarration,
  defaultNarrationId: values.defaultNarrationId ? Number(values.defaultNarrationId) : null,
  requireReferenceNumber: values.requireReferenceNumber,
  requireAttachment: values.requireAttachment,
  defaultDebitAccountId: values.defaultDebitAccountId
    ? Number(values.defaultDebitAccountId)
    : null,
  defaultCreditAccountId: values.defaultCreditAccountId
    ? Number(values.defaultCreditAccountId)
    : null,
  allowAccountOverride: values.allowAccountOverride,
  requireCostCategory: values.requireCostCategory,
  requireCostCenter: values.requireCostCenter,
  requireBranch: values.requireBranch,
  requireAgent: values.requireAgent,
  requireMember: values.requireMember,
  requireChitGroup: values.requireChitGroup,
  allowBackdatedTransaction: values.allowBackdatedTransaction,
  maximumBackdateDays: values.maximumBackdateDays
    ? Number(values.maximumBackdateDays)
    : null,
  requireApproval: values.requireApproval,
  approvalLevel: values.approvalLevel || null,
  minimumTransactionAmount: values.minimumTransactionAmount
    ? Number(values.minimumTransactionAmount)
    : null,
  maximumTransactionAmount: values.maximumTransactionAmount
    ? Number(values.maximumTransactionAmount)
    : null,
  allowPartialPayment: values.allowPartialPayment,
  allowMultipleAccounts: values.allowMultipleAccounts,
  allowMultipleBranches: values.allowMultipleBranches,
  allowReversal: values.allowReversal,
  requireSupportingDocument: values.requireSupportingDocument,
  branchScope: values.branchScope,
  branchIds: values.branchIds.map(Number),
  roleIds: values.roleIds.map(Number),
  userIds: values.userIds.map(Number),
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
  effectiveFrom: values.effectiveFrom || null,
  effectiveTo: values.effectiveTo || null,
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

export default function TransactionTypePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<TransactionTypeRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);
  const [narrations, setNarrations] = useState<StandardNarrationRecord[]>([]);
  const [summary, setSummary] = useState<TransactionTypeSummary>({
    totalTransactionTypes: 0,
    activeTypes: 0,
    inactiveTypes: 0,
    approvalRequired: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterNature, setFilterNature] = useState('');
  const [filterVoucher, setFilterVoucher] = useState('');
  const [filterApproval, setFilterApproval] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    category: '',
    nature: '',
    voucher: '',
    approval: '',
    branchId: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<TransactionTypeDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await transactionTypeApi.list({
        page,
        pageSize,
        search: query || undefined,
        transactionCategory: appliedFilters.category || undefined,
        transactionNature: appliedFilters.nature || undefined,
        voucherType: appliedFilters.voucher || undefined,
        requireApproval: appliedFilters.approval || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load transaction types.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [accountResult, branchResult, roleResult, userResult, narrationResult] =
        await Promise.all([
          accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          branchApi.list({ page: 1, pageSize: 100 }),
          roleApi.list({ page: 1, pageSize: 100 }),
          branchApi.managers(),
          standardNarrationApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        ]);
      setAccounts(accountResult.data);
      setBranches(branchResult.data);
      setRoles(roleResult.data);
      setUsers(userResult.data);
      setNarrations(narrationResult.data);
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

  const openEdit = async (record: TransactionTypeRecord) => {
    try {
      const detail = await transactionTypeApi.get(record.transactionTypeId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load transaction type.'
      );
    }
  };

  const openView = async (record: TransactionTypeRecord) => {
    try {
      const detail = await transactionTypeApi.get(record.transactionTypeId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load transaction type.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: TransactionTypeRecord) => {
    const action = record.status === 'Active' ? 'deactivate' : 'activate';
    if (
      !window.confirm(
        `${action === 'deactivate' ? 'Deactivate' : 'Activate'} transaction type "${record.transactionTypeName}"?`
      )
    ) {
      return;
    }
    try {
      await transactionTypeApi.toggleStatus(record.transactionTypeId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} transaction type.`
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      category: filterCategory,
      nature: filterNature,
      voucher: filterVoucher,
      approval: filterApproval,
      branchId: filterBranchId,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterCategory('');
    setFilterNature('');
    setFilterVoucher('');
    setFilterApproval('');
    setFilterBranchId('');
    setFilterStatus('');
    setAppliedFilters({
      category: '',
      nature: '',
      voucher: '',
      approval: '',
      branchId: '',
      status: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyTransactionTypeForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Transaction Type'
      : panelMode === 'edit'
        ? 'Edit Transaction Type'
        : 'Add Transaction Type';
  const systemLocked = Boolean(editing?.isSystemType);
  const summaryCards = useMemo(
    () => [
      { label: 'Total Transaction Types', value: summary.totalTransactionTypes },
      { label: 'Active Types', value: summary.activeTypes },
      { label: 'Inactive Types', value: summary.inactiveTypes },
      { label: 'Approval Required', value: summary.approvalRequired },
    ],
    [summary]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Transaction Types</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Configure and manage transaction classifications
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Transaction Type"
            aria-label="Add Transaction Type"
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
            <label className="form-label small mb-1">Category</label>
            <select
              className="form-select"
              value={filterCategory}
              onChange={(event) => setFilterCategory(event.target.value)}
            >
              <option value="">All</option>
              {TRANSACTION_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Nature</label>
            <select
              className="form-select"
              value={filterNature}
              onChange={(event) => setFilterNature(event.target.value)}
            >
              <option value="">All</option>
              {TRANSACTION_NATURES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Voucher Type</label>
            <select
              className="form-select"
              value={filterVoucher}
              onChange={(event) => setFilterVoucher(event.target.value)}
            >
              <option value="">All</option>
              {VOUCHER_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Approval</label>
            <select
              className="form-select"
              value={filterApproval}
              onChange={(event) => setFilterApproval(event.target.value)}
            >
              <option value="">All</option>
              <option value="Yes">Required</option>
              <option value="No">Not Required</option>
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
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Nature</th>
                <th>Voucher Type</th>
                <th>Default Account</th>
                <th>Approval</th>
                <th>Branch</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    No transaction types found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.transactionTypeId}>
                    <td>
                      {record.transactionTypeCode}
                      {record.isSystemType ? (
                        <span className="badge text-bg-secondary ms-1">System</span>
                      ) : null}
                    </td>
                    <td>{record.transactionTypeName}</td>
                    <td>{record.transactionCategory}</td>
                    <td>{record.transactionNature}</td>
                    <td>{record.voucherType}</td>
                    <td>{record.defaultAccountLabel ?? '-'}</td>
                    <td>{record.requireApproval ? 'Required' : 'Not Required'}</td>
                    <td>
                      {record.branchScope === 'All Branches'
                        ? 'All'
                        : record.branchNames || `Selected (${record.branchCount})`}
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
                          onClick={() => void openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title={record.status === 'Active' ? 'Deactivate' : 'Activate'}
                          disabled={record.status === 'Active' && record.isSystemType}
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
              <Shuffle size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Voucher, Accounting, Controls, Access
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
                  await transactionTypeApi.update(editing.transactionTypeId, payload);
                } else {
                  await transactionTypeApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save transaction type.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const readOnly = panelMode === 'view';
              const filteredNarrations = narrations.filter(
                (item) =>
                  item.voucherTypes.includes(values.voucherType) || item.voucherTypes.length === 0
              );

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Transaction Type Code <span className="req">*</span>
                        </label>
                        <Field
                          name="transactionTypeCode"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Transaction Type Name <span className="req">*</span>
                        </label>
                        <Field
                          name="transactionTypeName"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                        />
                        <ErrorMessage
                          name="transactionTypeName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Short Name</label>
                        <Field name="shortName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Transaction Category <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="transactionCategory"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                        >
                          {TRANSACTION_CATEGORIES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Transaction Nature <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="transactionNature"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                        >
                          {TRANSACTION_NATURES.map((item) => (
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
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">B. Voucher Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Voucher Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="voucherType"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('voucherType', event.target.value);
                            void setFieldValue('defaultNarrationId', '');
                          }}
                        >
                          {VOUCHER_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Default Voucher Prefix
                        </label>
                        <Field
                          name="defaultVoucherPrefix"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Narration</label>
                        <Field
                          as="select"
                          name="defaultNarrationId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {filteredNarrations.map((item) => (
                            <option key={item.narrationId} value={item.narrationId}>
                              {item.narrationCode} — {item.narrationTitle}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="autoVoucherNumber"
                          label="Auto Voucher Number"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowManualVoucherNumber"
                          label="Allow Manual Voucher Number"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireNarration"
                          label="Require Narration"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireReferenceNumber"
                          label="Require Reference Number"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireAttachment"
                          label="Require Attachment"
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Accounting Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Default Debit Account
                        </label>
                        <Field
                          as="select"
                          name="defaultDebitAccountId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {accounts.map((item) => (
                            <option key={item.accountId} value={item.accountId}>
                              {item.accountCode} — {item.accountName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Default Credit Account
                        </label>
                        <Field
                          as="select"
                          name="defaultCreditAccountId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {accounts.map((item) => (
                            <option key={item.accountId} value={item.accountId}>
                              {item.accountCode} — {item.accountName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowAccountOverride"
                          label="Allow Account Override"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireCostCategory"
                          label="Require Cost Category"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireCostCenter"
                          label="Require Cost Center"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle name="requireBranch" label="Require Branch" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle name="requireAgent" label="Require Agent" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle name="requireMember" label="Require Member" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireChitGroup"
                          label="Require Chit Group"
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Transaction Controls</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <Toggle
                          name="allowBackdatedTransaction"
                          label="Allow Backdated Transaction"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Maximum Backdate Days
                        </label>
                        <Field
                          name="maximumBackdateDays"
                          type="number"
                          className="form-control"
                          min="0"
                          disabled={readOnly || !values.allowBackdatedTransaction}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireApproval"
                          label="Require Approval"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Approval Level</label>
                        <Field
                          as="select"
                          name="approvalLevel"
                          className="form-select"
                          disabled={readOnly || !values.requireApproval}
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
                        <label className="form-label branch-form-label">
                          Minimum Transaction Amount
                        </label>
                        <Field
                          name="minimumTransactionAmount"
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Maximum Transaction Amount
                        </label>
                        <Field
                          name="maximumTransactionAmount"
                          type="number"
                          className="form-control"
                          min="0"
                          step="0.01"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowPartialPayment"
                          label="Allow Partial Payment"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowMultipleAccounts"
                          label="Allow Multiple Accounts"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowMultipleBranches"
                          label="Allow Multiple Branches"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle name="allowReversal" label="Allow Reversal" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="requireSupportingDocument"
                          label="Require Supporting Document"
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">E. Branch & User Access</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Branch Applicability</label>
                        <Field
                          as="select"
                          name="branchScope"
                          className="form-select"
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('branchScope', event.target.value);
                            if (event.target.value === 'All Branches') {
                              void setFieldValue('branchIds', []);
                            }
                          }}
                        >
                          <option value="All Branches">All Branches</option>
                          <option value="Selected Branches">Selected Branches</option>
                        </Field>
                      </div>
                      {values.branchScope === 'Selected Branches' ? (
                        <div className="col-md-8">
                          <label className="form-label branch-form-label">
                            Branches <span className="req">*</span>
                          </label>
                          <Field
                            as="select"
                            multiple
                            name="branchIds"
                            className="form-select"
                            disabled={readOnly}
                            value={values.branchIds}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const selected = Array.from(event.target.selectedOptions).map(
                                (option) => option.value
                              );
                              void setFieldValue('branchIds', selected);
                            }}
                          >
                            {branches.map((item) => (
                              <option key={item.branchID} value={item.branchID}>
                                {item.branchName}
                              </option>
                            ))}
                          </Field>
                          <ErrorMessage
                            name="branchIds"
                            component="div"
                            className="text-danger small"
                          />
                        </div>
                      ) : null}
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Allowed Roles</label>
                        <Field
                          as="select"
                          multiple
                          name="roleIds"
                          className="form-select"
                          disabled={readOnly}
                          value={values.roleIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('roleIds', selected);
                          }}
                        >
                          {roles.map((item) => (
                            <option key={item.roleID} value={item.roleID}>
                              {item.roleName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Allowed Users</label>
                        <Field
                          as="select"
                          multiple
                          name="userIds"
                          className="form-select"
                          disabled={readOnly}
                          value={values.userIds}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('userIds', selected);
                          }}
                        >
                          {users.map((item) => (
                            <option key={item.userID} value={item.userID}>
                              {item.fullName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Display Order</label>
                        <Field
                          name="displayOrder"
                          type="number"
                          className="form-control"
                          min="0"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Effective From</label>
                        <Field
                          name="effectiveFrom"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Effective To</label>
                        <Field
                          name="effectiveTo"
                          type="date"
                          className="form-control"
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
