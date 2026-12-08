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
import { accountApi, type AccountListRecord } from '../../services/accountService';
import {
  ACCOUNT_TYPES,
  ACCOUNT_USAGES,
  APPROVAL_LEVELS,
  BANK_TYPES,
  COMMON_BANKS,
  COMPANIES,
  bankApi,
  emptyBankForm,
  type BankDetail,
  type BankFormValues,
  type BankRecord,
  type BankSummary,
} from '../../services/bankService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  bankName: Yup.string().trim().required('Bank name is required'),
  bankType: Yup.string().required('Bank type is required'),
  accountHolderName: Yup.string().trim().required('Account holder name is required'),
  accountType: Yup.string().required('Account type is required'),
  ifscCode: Yup.string().trim().required('IFSC code is required'),
  bankBranchName: Yup.string().trim().required('Bank branch name is required'),
  status: Yup.string().required('Status is required'),
  accountNumber: Yup.string().nullable(),
  confirmAccountNumber: Yup.string().when('accountNumber', {
    is: (value: string) => Boolean(value && value.trim()),
    then: (s) =>
      s
        .required('Confirm account number')
        .oneOf([Yup.ref('accountNumber')], 'Account numbers must match'),
    otherwise: (s) => s.nullable(),
  }),
  branchIds: Yup.array().when('branchScope', {
    is: 'Selected Branches',
    then: (s) => s.min(1, 'Select at least one branch'),
    otherwise: (s) => s,
  }),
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

const toForm = (detail: BankDetail | BankRecord): BankFormValues => ({
  ...emptyBankForm(),
  bankCode: detail.bankCode,
  bankName: detail.bankName,
  bankShortName: detail.bankShortName ?? '',
  bankType: detail.bankType,
  description: detail.description ?? '',
  status: detail.status,
  accountHolderName: detail.accountHolderName,
  accountNumber: '',
  confirmAccountNumber: '',
  accountType: detail.accountType,
  ifscCode: detail.ifscCode,
  micrCode: detail.micrCode ?? '',
  bankBranchName: detail.bankBranchName,
  branchAddress: detail.branchAddress ?? '',
  city: detail.city ?? '',
  district: detail.district ?? '',
  state: detail.state ?? '',
  pincode: detail.pincode ?? '',
  companyName: detail.companyName ?? 'Chit Solution',
  branchScope: detail.branchScope,
  branchIds: detail.branchIds.map(String),
  defaultBranchId: detail.defaultBranchId ? String(detail.defaultBranchId) : '',
  responsiblePersonId: detail.responsiblePersonId ? String(detail.responsiblePersonId) : '',
  accountUsages: detail.accountUsages,
  linkedLedgerAccountId: detail.linkedLedgerAccountId
    ? String(detail.linkedLedgerAccountId)
    : '',
  openingBalance: String(detail.openingBalance ?? 0),
  openingBalanceType: detail.openingBalanceType,
  openingBalanceDate: detail.openingBalanceDate ?? '',
  reconciliationRequired: detail.reconciliationRequired,
  allowDirectPosting: detail.allowDirectPosting,
  allowBankTransfers: detail.allowBankTransfers,
  allowChequeTransactions: detail.allowChequeTransactions,
  allowOnlineTransactions: detail.allowOnlineTransactions,
  upiId: detail.upiId ?? '',
  upiEnabled: detail.upiEnabled,
  netBankingEnabled: detail.netBankingEnabled,
  neftEnabled: detail.neftEnabled,
  rtgsEnabled: detail.rtgsEnabled,
  impsEnabled: detail.impsEnabled,
  chequeEnabled: detail.chequeEnabled,
  minimumTransferAmount:
    detail.minimumTransferAmount === null ? '' : String(detail.minimumTransferAmount),
  maximumTransferAmount:
    detail.maximumTransferAmount === null ? '' : String(detail.maximumTransferAmount),
  approvalRequired: detail.approvalRequired,
  approvalLevel: detail.approvalLevel ?? '',
  customerId: detail.customerId ?? '',
  bankContactNumber: detail.bankContactNumber ?? '',
  bankEmail: detail.bankEmail ?? '',
  relationshipManager: detail.relationshipManager ?? '',
  accountOpeningDate: detail.accountOpeningDate ?? '',
  accountClosingDate: detail.accountClosingDate ?? '',
  supportingDocuments: detail.supportingDocuments ?? '',
  remarks: detail.remarks ?? '',
});

const buildPayload = (values: BankFormValues) => ({
  bankCode: values.bankCode.trim() || null,
  bankName: values.bankName.trim(),
  bankShortName: values.bankShortName.trim() || null,
  bankType: values.bankType,
  description: values.description.trim() || null,
  status: values.status,
  accountHolderName: values.accountHolderName.trim(),
  accountNumber: values.accountNumber.trim() || null,
  confirmAccountNumber: values.confirmAccountNumber.trim() || null,
  accountType: values.accountType,
  ifscCode: values.ifscCode.trim().toUpperCase(),
  micrCode: values.micrCode.trim() || null,
  bankBranchName: values.bankBranchName.trim(),
  branchAddress: values.branchAddress.trim() || null,
  city: values.city.trim() || null,
  district: values.district.trim() || null,
  state: values.state.trim() || null,
  pincode: values.pincode.trim() || null,
  companyName: values.companyName,
  branchScope: values.branchScope,
  branchIds: values.branchIds.map(Number),
  defaultBranchId: values.defaultBranchId ? Number(values.defaultBranchId) : null,
  responsiblePersonId: values.responsiblePersonId
    ? Number(values.responsiblePersonId)
    : null,
  accountUsages: values.accountUsages,
  linkedLedgerAccountId: values.linkedLedgerAccountId
    ? Number(values.linkedLedgerAccountId)
    : null,
  openingBalance: values.openingBalance ? Number(values.openingBalance) : 0,
  openingBalanceType: values.openingBalanceType,
  openingBalanceDate: values.openingBalanceDate || null,
  reconciliationRequired: values.reconciliationRequired,
  allowDirectPosting: values.allowDirectPosting,
  allowBankTransfers: values.allowBankTransfers,
  allowChequeTransactions: values.allowChequeTransactions,
  allowOnlineTransactions: values.allowOnlineTransactions,
  upiId: values.upiId.trim() || null,
  upiEnabled: values.upiEnabled,
  netBankingEnabled: values.netBankingEnabled,
  neftEnabled: values.neftEnabled,
  rtgsEnabled: values.rtgsEnabled,
  impsEnabled: values.impsEnabled,
  chequeEnabled: values.chequeEnabled,
  minimumTransferAmount: values.minimumTransferAmount
    ? Number(values.minimumTransferAmount)
    : null,
  maximumTransferAmount: values.maximumTransferAmount
    ? Number(values.maximumTransferAmount)
    : null,
  approvalRequired: values.approvalRequired,
  approvalLevel: values.approvalLevel || null,
  customerId: values.customerId.trim() || null,
  bankContactNumber: values.bankContactNumber.trim() || null,
  bankEmail: values.bankEmail.trim() || null,
  relationshipManager: values.relationshipManager.trim() || null,
  accountOpeningDate: values.accountOpeningDate || null,
  accountClosingDate: values.accountClosingDate || null,
  supportingDocuments: values.supportingDocuments.trim() || null,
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

export default function BankPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<BankRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);
  const [summary, setSummary] = useState<BankSummary>({
    totalBankAccounts: 0,
    activeBankAccounts: 0,
    totalBankBalance: 0,
    reconciliationPending: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBankType, setFilterBankType] = useState('');
  const [filterAccountType, setFilterAccountType] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterReconciliation, setFilterReconciliation] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    bankType: '',
    accountType: '',
    branchId: '',
    status: '',
    reconciliation: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<BankDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await bankApi.list({
        page,
        pageSize,
        search: query || undefined,
        bankType: appliedFilters.bankType || undefined,
        accountType: appliedFilters.accountType || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        status: appliedFilters.status || undefined,
        reconciliation: appliedFilters.reconciliation || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load banks.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, accountResult, userResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        branchApi.managers(),
      ]);
      setBranches(branchResult.data);
      setAccounts(accountResult.data);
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

  const openEdit = async (record: BankRecord) => {
    try {
      const detail = await bankApi.get(record.bankId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load bank.'
      );
    }
  };

  const openView = async (record: BankRecord) => {
    try {
      const detail = await bankApi.get(record.bankId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load bank.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: BankRecord) => {
    const action = record.status === 'Active' ? 'deactivate' : 'activate';
    if (
      !window.confirm(
        `${action === 'deactivate' ? 'Deactivate' : 'Activate'} bank "${record.bankName}"?`
      )
    ) {
      return;
    }
    try {
      await bankApi.toggleStatus(record.bankId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} bank.`
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      bankType: filterBankType,
      accountType: filterAccountType,
      branchId: filterBranchId,
      status: filterStatus,
      reconciliation: filterReconciliation,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterBankType('');
    setFilterAccountType('');
    setFilterBranchId('');
    setFilterStatus('');
    setFilterReconciliation('');
    setAppliedFilters({
      bankType: '',
      accountType: '',
      branchId: '',
      status: '',
      reconciliation: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyBankForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Bank'
      : panelMode === 'edit'
        ? 'Edit Bank'
        : 'Add Bank';

  const summaryCards = useMemo(
    () => [
      { label: 'Total Bank Accounts', value: String(summary.totalBankAccounts) },
      { label: 'Active Bank Accounts', value: String(summary.activeBankAccounts) },
      { label: 'Total Bank Balance', value: money(summary.totalBankBalance) },
      { label: 'Reconciliation Pending', value: String(summary.reconciliationPending) },
    ],
    [summary]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Banks</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage company bank accounts and payment channels
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Bank"
            aria-label="Add Bank"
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
                placeholder="Code, name, IFSC..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Bank Type</label>
            <select
              className="form-select"
              value={filterBankType}
              onChange={(event) => setFilterBankType(event.target.value)}
            >
              <option value="">All</option>
              {BANK_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Account Type</label>
            <select
              className="form-select"
              value={filterAccountType}
              onChange={(event) => setFilterAccountType(event.target.value)}
            >
              <option value="">All</option>
              {ACCOUNT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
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
          <div className="col-md-2">
            <label className="form-label small mb-1">Reconciliation</label>
            <select
              className="form-select"
              value={filterReconciliation}
              onChange={(event) => setFilterReconciliation(event.target.value)}
            >
              <option value="">All</option>
              <option value="Enabled">Enabled</option>
              <option value="Disabled">Disabled</option>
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
                <th>Bank Code</th>
                <th>Bank Name</th>
                <th>Account Holder</th>
                <th>Account Number</th>
                <th>Account Type</th>
                <th>IFSC</th>
                <th>Branch</th>
                <th>Ledger Account</th>
                <th>Current Balance</th>
                <th>Reconciliation</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center text-muted py-4">
                    No banks found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.bankId}>
                    <td>{record.bankCode}</td>
                    <td>{record.bankName}</td>
                    <td>{record.accountHolderName}</td>
                    <td>{record.accountNumberMasked ?? '-'}</td>
                    <td>{record.accountType}</td>
                    <td>{record.ifscCode}</td>
                    <td>
                      {record.branchScope === 'All Branches'
                        ? 'All'
                        : record.branchNames ||
                          record.defaultBranchName ||
                          `Selected (${record.branchCount})`}
                    </td>
                    <td>
                      {record.linkedLedgerAccountCode
                        ? `${record.linkedLedgerAccountCode} — ${record.linkedLedgerAccountName}`
                        : (record.linkedLedgerAccountName ?? '-')}
                    </td>
                    <td>{money(record.currentBalance)}</td>
                    <td>{record.reconciliationRequired ? 'Enabled' : 'Disabled'}</td>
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
              Sections: Basic, Account, Mapping, Accounting, Payments, Additional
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
              if (panelMode === 'create' && !values.accountNumber.trim()) {
                helpers.setFieldError('accountNumber', 'Account number is required');
                helpers.setSubmitting(false);
                return;
              }
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await bankApi.update(editing.bankId, payload);
                } else {
                  await bankApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save bank.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const readOnly = panelMode === 'view';

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Bank Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Bank Code <span className="req">*</span>
                        </label>
                        <Field
                          name="bankCode"
                          className="form-control"
                          disabled={readOnly || panelMode === 'edit'}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Bank Name <span className="req">*</span>
                        </label>
                        <Field
                          name="bankName"
                          className="form-control"
                          list="common-banks"
                          disabled={readOnly}
                        />
                        <datalist id="common-banks">
                          {COMMON_BANKS.map((item) => (
                            <option key={item} value={item} />
                          ))}
                        </datalist>
                        <ErrorMessage
                          name="bankName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Bank Short Name</label>
                        <Field name="bankShortName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Bank Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="bankType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {BANK_TYPES.map((item) => (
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
                    <h6 className="branch-form-section-title">B. Bank Account Details</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Account Holder Name <span className="req">*</span>
                        </label>
                        <Field
                          name="accountHolderName"
                          className="form-control"
                          disabled={readOnly}
                        />
                        <ErrorMessage
                          name="accountHolderName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Account Number {panelMode === 'create' ? <span className="req">*</span> : null}
                        </label>
                        <Field
                          name="accountNumber"
                          type="password"
                          className="form-control"
                          disabled={readOnly}
                          autoComplete="new-password"
                          placeholder={
                            editing?.accountNumberMasked
                              ? `Current ${editing.accountNumberMasked}`
                              : 'Secure account number'
                          }
                        />
                        <ErrorMessage
                          name="accountNumber"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Confirm Account Number
                        </label>
                        <Field
                          name="confirmAccountNumber"
                          type="password"
                          className="form-control"
                          disabled={readOnly}
                          autoComplete="new-password"
                        />
                        <ErrorMessage
                          name="confirmAccountNumber"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="accountType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {ACCOUNT_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          IFSC Code <span className="req">*</span>
                        </label>
                        <Field name="ifscCode" className="form-control" disabled={readOnly} />
                        <ErrorMessage
                          name="ifscCode"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">MICR Code</label>
                        <Field name="micrCode" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Bank Branch Name <span className="req">*</span>
                        </label>
                        <Field
                          name="bankBranchName"
                          className="form-control"
                          disabled={readOnly}
                        />
                        <ErrorMessage
                          name="bankBranchName"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Branch Address</label>
                        <Field
                          as="textarea"
                          name="branchAddress"
                          className="form-control"
                          rows={2}
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">City</label>
                        <Field name="city" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">District</label>
                        <Field name="district" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">State</label>
                        <Field name="state" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Pincode</label>
                        <Field name="pincode" className="form-control" disabled={readOnly} />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Company & Branch Mapping</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Company</label>
                        <Field
                          as="select"
                          name="companyName"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {COMPANIES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Branch Applicability
                        </label>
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
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Default Branch</label>
                        <Field
                          as="select"
                          name="defaultBranchId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {branches.map((item) => (
                            <option key={item.branchID} value={item.branchID}>
                              {item.branchName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      {values.branchScope === 'Selected Branches' ? (
                        <div className="col-md-6">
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
                        <label className="form-label branch-form-label">Responsible Person</label>
                        <Field
                          as="select"
                          name="responsiblePersonId"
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
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Account Usage</label>
                        <Field
                          as="select"
                          multiple
                          name="accountUsages"
                          className="form-select"
                          disabled={readOnly}
                          value={values.accountUsages}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('accountUsages', selected);
                          }}
                        >
                          {ACCOUNT_USAGES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <small className="text-muted">Hold Ctrl/Cmd to select multiple</small>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Accounting Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Linked Ledger Account
                        </label>
                        <Field
                          as="select"
                          name="linkedLedgerAccountId"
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
                      <div className="col-md-2">
                        <label className="form-label branch-form-label">Opening Balance</label>
                        <Field
                          name="openingBalance"
                          type="number"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label branch-form-label">
                          Opening Balance Type
                        </label>
                        <Field
                          as="select"
                          name="openingBalanceType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="Debit">Debit</option>
                          <option value="Credit">Credit</option>
                        </Field>
                      </div>
                      <div className="col-md-2">
                        <label className="form-label branch-form-label">
                          Opening Balance Date
                        </label>
                        <Field
                          name="openingBalanceDate"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="reconciliationRequired"
                          label="Reconciliation Required"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowDirectPosting"
                          label="Allow Direct Posting"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowBankTransfers"
                          label="Allow Bank Transfers"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowChequeTransactions"
                          label="Allow Cheque Transactions"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="allowOnlineTransactions"
                          label="Allow Online Transactions"
                          disabled={readOnly}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">E. Payment Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">UPI ID</label>
                        <Field name="upiId" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle name="upiEnabled" label="UPI Enabled" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <Toggle
                          name="netBankingEnabled"
                          label="Net Banking Enabled"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <Toggle name="neftEnabled" label="NEFT Enabled" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <Toggle name="rtgsEnabled" label="RTGS Enabled" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <Toggle name="impsEnabled" label="IMPS Enabled" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <Toggle name="chequeEnabled" label="Cheque Enabled" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Minimum Transfer Amount
                        </label>
                        <Field
                          name="minimumTransferAmount"
                          type="number"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">
                          Maximum Transfer Amount
                        </label>
                        <Field
                          name="maximumTransferAmount"
                          type="number"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
                        <Toggle
                          name="approvalRequired"
                          label="Approval Required"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-3">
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
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">F. Additional Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Customer ID</label>
                        <Field name="customerId" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Bank Contact Number
                        </label>
                        <Field
                          name="bankContactNumber"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Bank Email</label>
                        <Field name="bankEmail" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Relationship Manager
                        </label>
                        <Field
                          name="relationshipManager"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Opening Date
                        </label>
                        <Field
                          name="accountOpeningDate"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Closing Date
                        </label>
                        <Field
                          name="accountClosingDate"
                          type="date"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Supporting Documents
                        </label>
                        <Field
                          name="supportingDocuments"
                          className="form-control"
                          disabled={readOnly}
                          placeholder="Document refs / URLs"
                        />
                      </div>
                      <div className="col-md-6">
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
