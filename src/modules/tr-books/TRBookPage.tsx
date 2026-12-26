/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the trbook page for the tr books.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  BookOpen,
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
import { bankApi, type BankRecord } from '../../services/bankService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { departmentApi, type DepartmentRecord } from '../../services/departmentService';
import { roleApi, type RoleRecord } from '../../services/roleService';
import {
  COMPANIES,
  NUMBER_RESET_FREQUENCIES,
  TR_BOOK_TYPES,
  emptyTrBookForm,
  trBookApi,
  type FinancialYearOption,
  type TrBookDetail,
  type TrBookFormValues,
  type TrBookRecord,
  type TrBookSummary,
} from '../../services/trBookService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { StatusBadge } from '../../components/ui';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  trBookName: Yup.string().trim().required('TR Book name is required'),
  trBookType: Yup.string().required('TR Book type is required'),
  status: Yup.string().required('Status is required'),
  companyName: Yup.string().required('Company is required'),
  branchId: Yup.string().required('Branch is required'),
  financialYearId: Yup.string().required('Financial year is required'),
  linkedLedgerAccountId: Yup.string().required('Linked ledger account is required'),
  linkedBankId: Yup.string().when('trBookType', {
    is: 'Bank Book',
    then: (s) => s.required('Linked bank is required for Bank Book'),
    otherwise: (s) => s.nullable(),
  }),
  openingBalance: Yup.number()
    .typeError('Opening balance is required')
    .required('Opening balance is required'),
  openingBalanceType: Yup.string().required('Opening balance type is required'),
  openingBalanceDate: Yup.string().required('Opening balance date is required'),
  backdateLimitDays: Yup.number()
    .nullable()
    .when('allowBackdatedEntries', {
      is: true,
      then: (s) =>
        s
          .typeError('Backdate limit days is required')
          .required('Backdate limit days is required')
          .min(0),
      otherwise: (s) => s.nullable(),
    }),
});

/*
 * This function is used to define the PanelMode type.
*/
type PanelMode = 'create' | 'edit' | 'view';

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
const toForm = (detail: TrBookDetail | TrBookRecord): TrBookFormValues => ({
  ...emptyTrBookForm(),
  trBookCode: detail.trBookCode,
  trBookName: detail.trBookName,
  trBookType: detail.trBookType,
  bookNumber: detail.bookNumber ?? '',
  description: detail.description ?? '',
  status: detail.status,
  companyName: detail.companyName ?? 'Chit Solution',
  branchId: detail.branchId ? String(detail.branchId) : '',
  departmentId: detail.departmentId ? String(detail.departmentId) : '',
  responsiblePersonId: detail.responsiblePersonId ? String(detail.responsiblePersonId) : '',
  financialYearId: detail.financialYearId ? String(detail.financialYearId) : '',
  linkedAccountGroupId: detail.linkedAccountGroupId ? String(detail.linkedAccountGroupId) : '',
  linkedAccountGroupName: detail.linkedAccountGroupName ?? '',
  linkedLedgerAccountId: detail.linkedLedgerAccountId
    ? String(detail.linkedLedgerAccountId)
    : '',
  linkedBankId: detail.linkedBankId ? String(detail.linkedBankId) : '',
  accountNature: detail.accountNature ?? '',
  openingBalance: String(detail.openingBalance ?? 0),
  openingBalanceType: detail.openingBalanceType,
  openingBalanceDate: detail.openingBalanceDate ?? '',
  voucherNumberPrefix: detail.voucherNumberPrefix ?? '',
  autoNumberGeneration: detail.autoNumberGeneration,
  startingNumber: String(detail.startingNumber ?? 1),
  numberResetFrequency: detail.numberResetFrequency,
  allowBackdatedEntries: detail.allowBackdatedEntries,
  backdateLimitDays:
    detail.backdateLimitDays === null || detail.backdateLimitDays === undefined
      ? ''
      : String(detail.backdateLimitDays),
  requireNarration: detail.requireNarration,
  requireReferenceNumber: detail.requireReferenceNumber,
  allowManualEntry: detail.allowManualEntry,
  requireApproval: detail.requireApproval,
  displayOrder:
    detail.displayOrder === null || detail.displayOrder === undefined
      ? ''
      : String(detail.displayOrder),
  allowedRoleIds: detail.allowedRoleIds.map(String),
  allowedUserIds: detail.allowedUserIds.map(String),
  allowView: detail.allowView,
  allowEntry: detail.allowEntry,
  allowEdit: detail.allowEdit,
  allowApproval: detail.allowApproval,
  allowExport: detail.allowExport,
});

/*
 * This function is used to define the buildPayload type.
*/
const buildPayload = (values: TrBookFormValues) => ({
  trBookCode: values.trBookCode.trim() || null,
  trBookName: values.trBookName.trim(),
  trBookType: values.trBookType,
  bookNumber: values.bookNumber.trim() || null,
  description: values.description.trim() || null,
  status: values.status,
  companyName: values.companyName,
  branchId: Number(values.branchId),
  departmentId: values.departmentId ? Number(values.departmentId) : null,
  responsiblePersonId: values.responsiblePersonId
    ? Number(values.responsiblePersonId)
    : null,
  financialYearId: Number(values.financialYearId),
  linkedLedgerAccountId: Number(values.linkedLedgerAccountId),
  linkedBankId: values.linkedBankId ? Number(values.linkedBankId) : null,
  openingBalance: values.openingBalance ? Number(values.openingBalance) : 0,
  openingBalanceType: values.openingBalanceType,
  openingBalanceDate: values.openingBalanceDate || null,
  voucherNumberPrefix: values.voucherNumberPrefix.trim() || null,
  autoNumberGeneration: values.autoNumberGeneration,
  startingNumber: values.startingNumber ? Number(values.startingNumber) : 1,
  numberResetFrequency: values.numberResetFrequency,
  allowBackdatedEntries: values.allowBackdatedEntries,
  backdateLimitDays: values.backdateLimitDays ? Number(values.backdateLimitDays) : null,
  requireNarration: values.requireNarration,
  requireReferenceNumber: values.requireReferenceNumber,
  allowManualEntry: values.allowManualEntry,
  requireApproval: values.requireApproval,
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
  allowedRoleIds: values.allowedRoleIds.map(Number),
  allowedUserIds: values.allowedUserIds.map(Number),
  allowView: values.allowView,
  allowEntry: values.allowEntry,
  allowEdit: values.allowEdit,
  allowApproval: values.allowApproval,
  allowExport: values.allowExport,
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
 * This function is used to define the ledgerFilterForType type.
*/
const ledgerFilterForType = (trBookType: string, account: AccountListRecord) => {
  if (trBookType === 'Cash Book') return account.accountType === 'Cash-in-Hand';
  if (trBookType === 'Bank Book') return account.accountType === 'Bank Accounts';
  return true;
};

/*
 * This function is used to define the TRBookPage type.
*/
export default function TRBookPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<TrBookRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [banks, setBanks] = useState<BankRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [summary, setSummary] = useState<TrBookSummary>({
    totalTrBooks: 0,
    activeTrBooks: 0,
    cashBooks: 0,
    bankBooks: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterTrBookType, setFilterTrBookType] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterFinancialYearId, setFilterFinancialYearId] = useState('');
  const [filterLinkedAccountId, setFilterLinkedAccountId] = useState('');
  const [filterResponsiblePersonId, setFilterResponsiblePersonId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    trBookType: '',
    branchId: '',
    financialYearId: '',
    linkedLedgerAccountId: '',
    responsiblePersonId: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<TrBookDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await trBookApi.list({
        page,
        pageSize,
        search: query || undefined,
        trBookType: appliedFilters.trBookType || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        financialYearId: appliedFilters.financialYearId
          ? Number(appliedFilters.financialYearId)
          : undefined,
        linkedLedgerAccountId: appliedFilters.linkedLedgerAccountId
          ? Number(appliedFilters.linkedLedgerAccountId)
          : undefined,
        responsiblePersonId: appliedFilters.responsiblePersonId
          ? Number(appliedFilters.responsiblePersonId)
          : undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSummary(result.summary);
      if (result.financialYears?.length) setFinancialYears(result.financialYears);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load TR books.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, deptResult, accountResult, bankResult, userResult, roleResult, meta] =
        await Promise.all([
          branchApi.list({ page: 1, pageSize: 100 }),
          departmentApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          bankApi.list({ page: 1, pageSize: 200, status: 'Active' }),
          branchApi.managers(),
          roleApi.list({ page: 1, pageSize: 200 }),
          trBookApi.meta(),
        ]);
      setBranches(branchResult.data);
      setDepartments(deptResult.data);
      setAccounts(accountResult.data);
      setBanks(bankResult.data);
      setUsers(userResult.data);
      setRoles(roleResult.data);
      setFinancialYears(meta.financialYears);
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

  const openEdit = async (record: TrBookRecord) => {
    try {
      const detail = await trBookApi.get(record.trBookId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load TR book.'
      );
    }
  };

  const openView = (record: TrBookRecord) => {
    navigate(`/masters/tr-book-management/${record.trBookId}/register`);
  };

  const openFormView = async (record: TrBookRecord) => {
    try {
      const detail = await trBookApi.get(record.trBookId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load TR book.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: TrBookRecord) => {
    const action = record.status === 'Active' ? 'deactivate' : 'activate';
    if (
      !window.confirm(
        `${action === 'deactivate' ? 'Deactivate' : 'Activate'} TR Book "${record.trBookName}"?`
      )
    ) {
      return;
    }
    try {
      await trBookApi.toggleStatus(record.trBookId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} TR book.`
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      trBookType: filterTrBookType,
      branchId: filterBranchId,
      financialYearId: filterFinancialYearId,
      linkedLedgerAccountId: filterLinkedAccountId,
      responsiblePersonId: filterResponsiblePersonId,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterTrBookType('');
    setFilterBranchId('');
    setFilterFinancialYearId('');
    setFilterLinkedAccountId('');
    setFilterResponsiblePersonId('');
    setFilterStatus('');
    setAppliedFilters({
      trBookType: '',
      branchId: '',
      financialYearId: '',
      linkedLedgerAccountId: '',
      responsiblePersonId: '',
      status: '',
    });
    setPage(1);
  };

  const uniqueCode = useEntryUniqueCode(
    panelOpen && panelMode === 'create' ? 'trBook' : undefined,
    editing?.trBookCode
  );
  const initialValues = editing
    ? toForm(editing)
    : { ...emptyTrBookForm(), trBookCode: uniqueCode.code };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View TR Book' : panelMode === 'edit' ? 'Edit TR Book' : 'Add TR Book';

  const summaryCards = useMemo(
    () => [
      { label: 'Total TR Books', value: String(summary.totalTrBooks) },
      { label: 'Active TR Books', value: String(summary.activeTrBooks) },
      { label: 'Cash Books', value: String(summary.cashBooks) },
      { label: 'Bank Books', value: String(summary.bankBooks) },
    ],
    [summary]
  );

  const branchDepartments = (branchId: string) =>
    departments.filter((item) => !branchId || String(item.branchId) === branchId);

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">TR Book Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage branch-wise cash and bank transaction registers.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add TR Book"
            aria-label="Add TR Book"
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
              <span className="input-group-text">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Code or name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">TR Book Type</label>
            <select
              className="form-select"
              value={filterTrBookType}
              onChange={(e) => setFilterTrBookType(e.target.value)}
            >
              <option value="">All</option>
              {TR_BOOK_TYPES.map((item) => (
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
              onChange={(e) => setFilterBranchId(e.target.value)}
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
            <label className="form-label small mb-1">Financial Year</label>
            <select
              className="form-select"
              value={filterFinancialYearId}
              onChange={(e) => setFilterFinancialYearId(e.target.value)}
            >
              <option value="">All</option>
              {financialYears.map((item) => (
                <option key={item.financialYearId} value={item.financialYearId}>
                  {item.yearCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Linked Account</label>
            <select
              className="form-select"
              value={filterLinkedAccountId}
              onChange={(e) => setFilterLinkedAccountId(e.target.value)}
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
            <label className="form-label small mb-1">Responsible Person</label>
            <select
              className="form-select"
              value={filterResponsiblePersonId}
              onChange={(e) => setFilterResponsiblePersonId(e.target.value)}
            >
              <option value="">All</option>
              {users.map((item) => (
                <option key={item.userID} value={item.userID}>
                  {item.fullName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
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
                <th className="is-center">S.No</th>
                  <th>TR Book Code</th>
                <th>TR Book Name</th>
                <th>Book Type</th>
                <th>Branch</th>
                <th>Financial Year</th>
                <th>Linked Account</th>
                <th>Opening Balance</th>
                <th>Current Balance</th>
                <th>Responsible Person</th>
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
                    No TR books found.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.trBookId}>
                      <td className="is-center">{index + 1}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none"
                        onClick={() => openView(record)}
                      >
                        {record.trBookCode}
                      </button>
                    </td>
                    <td>{record.trBookName}</td>
                    <td>{record.trBookType}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>{record.financialYearCode ?? '-'}</td>
                    <td>
                      {record.linkedLedgerAccountCode
                        ? `${record.linkedLedgerAccountCode} — ${record.linkedLedgerAccountName ?? ''}`
                        : '-'}
                    </td>
                    <td>
                      {money(record.openingBalance)}{' '}
                      <span className="text-muted small">{record.openingBalanceType}</span>
                    </td>
                    <td>{money(record.currentBalance)}</td>
                    <td>{record.responsiblePersonName ?? '-'}</td>
                    <td>
                      <StatusBadge>{record.status}</StatusBadge>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="Open register"
                          onClick={() => openView(record)}
                        >
                          <BookOpen size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View details"
                          onClick={() => void openFormView(record)}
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
                          className="btn btn-sm btn-outline-warning"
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
          <div className="text-muted small">
            Showing {records.length} of {total}
          </div>
          <div className="d-flex gap-2 align-items-center">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>
            <span className="small">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {panelOpen ? (
        <div className="branch-offcanvas-backdrop">
          <div className="branch-offcanvas">
            <div className="branch-offcanvas-header">
              <h5 className="mb-0">{panelTitle}</h5>
              <EntryUniqueCode label="TR Book Code" value={editing?.trBookCode || uniqueCode.code} />
              <button type="button" className="btn btn-sm btn-light" onClick={closePanel}>
                <X size={16} />
              </button>
            </div>
            <div className="branch-offcanvas-body">
              <Formik
                initialValues={initialValues}
                enableReinitialize
                validationSchema={schema}
                onSubmit={async (values, helpers) => {
                  if (panelMode === 'view') return;
                  try {
                    const payload = buildPayload(values);
                    if (panelMode === 'edit' && editing) {
                      await trBookApi.update(editing.trBookId, payload);
                    } else {
                      await trBookApi.create(payload);
                    }
                    helpers.setSubmitting(false);
                    closePanel();
                    await loadRecords();
                  } catch (err: unknown) {
                    helpers.setSubmitting(false);
                    helpers.setStatus(
                      ((err as { response?: { data?: { message?: string } } })?.response?.data
                        ?.message) ?? 'Unable to save TR book.'
                    );
                  }
                }}
              >
                {({ values, setFieldValue, isSubmitting, status }) => {
                  const readOnly = panelMode === 'view';
                  const ledgerOptions = accounts.filter((item) =>
                    ledgerFilterForType(values.trBookType, item)
                  );

                  return (
                    <Form className="branch-form">
                      {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                      <div className="branch-form-section">
                        <h6 className="branch-form-section-title">A. Basic Details</h6>
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              TR Book Code <span className="req">*</span>
                            </label>
                            <Field
                              name="trBookCode"
                              className="form-control"
                              disabled={readOnly || panelMode === 'edit'}
                              placeholder="Auto generate if blank"
                            />
                          </div>
                          <div className="col-md-8">
                            <label className="form-label branch-form-label">
                              TR Book Name <span className="req">*</span>
                            </label>
                            <Field
                              name="trBookName"
                              className="form-control"
                              disabled={readOnly}
                            />
                            <ErrorMessage
                              name="trBookName"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              TR Book Type <span className="req">*</span>
                            </label>
                            <Field
                              as="select"
                              name="trBookType"
                              className="form-select"
                              disabled={readOnly}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                const next = e.target.value;
                                void setFieldValue('trBookType', next);
                                void setFieldValue('linkedLedgerAccountId', '');
                                void setFieldValue('linkedAccountGroupId', '');
                                void setFieldValue('linkedAccountGroupName', '');
                                void setFieldValue('accountNature', '');
                                if (next !== 'Bank Book') void setFieldValue('linkedBankId', '');
                              }}
                            >
                              {TR_BOOK_TYPES.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </Field>
                          </div>
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">Book Number</label>
                            <Field
                              name="bookNumber"
                              className="form-control"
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
                        <h6 className="branch-form-section-title">B. Organization Mapping</h6>
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              Company <span className="req">*</span>
                            </label>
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
                              Branch <span className="req">*</span>
                            </label>
                            <Field
                              as="select"
                              name="branchId"
                              className="form-select"
                              disabled={readOnly}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                void setFieldValue('branchId', e.target.value);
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
                            <label className="form-label branch-form-label">Department</label>
                            <Field
                              as="select"
                              name="departmentId"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Optional</option>
                              {branchDepartments(values.branchId).map((item) => (
                                <option key={item.departmentId} value={item.departmentId}>
                                  {item.departmentName}
                                </option>
                              ))}
                            </Field>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">
                              Responsible Person
                            </label>
                            <Field
                              as="select"
                              name="responsiblePersonId"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Optional</option>
                              {users.map((item) => (
                                <option key={item.userID} value={item.userID}>
                                  {item.fullName}
                                </option>
                              ))}
                            </Field>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">
                              Financial Year <span className="req">*</span>
                            </label>
                            <Field
                              as="select"
                              name="financialYearId"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Select year</option>
                              {financialYears.map((item) => (
                                <option key={item.financialYearId} value={item.financialYearId}>
                                  {item.yearCode} — {item.yearName}
                                </option>
                              ))}
                            </Field>
                            <ErrorMessage
                              name="financialYearId"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="branch-form-section">
                        <h6 className="branch-form-section-title">C. Account Configuration</h6>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">
                              Linked Ledger Account <span className="req">*</span>
                            </label>
                            <Field
                              as="select"
                              name="linkedLedgerAccountId"
                              className="form-select"
                              disabled={readOnly}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                const id = e.target.value;
                                void setFieldValue('linkedLedgerAccountId', id);
                                const account = accounts.find(
                                  (item) => String(item.accountId) === id
                                );
                                void setFieldValue(
                                  'linkedAccountGroupId',
                                  account?.accountGroupId ? String(account.accountGroupId) : ''
                                );
                                void setFieldValue(
                                  'linkedAccountGroupName',
                                  account?.accountGroupName ?? ''
                                );
                                void setFieldValue('accountNature', account?.accountNature ?? '');
                              }}
                            >
                              <option value="">Select ledger</option>
                              {ledgerOptions.map((item) => (
                                <option key={item.accountId} value={item.accountId}>
                                  {item.accountCode} — {item.accountName}
                                </option>
                              ))}
                            </Field>
                            <ErrorMessage
                              name="linkedLedgerAccountId"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">
                              Linked Account Group <span className="req">*</span>
                            </label>
                            <input
                              className="form-control"
                              value={values.linkedAccountGroupName || 'Auto fetch from ledger'}
                              disabled
                            />
                          </div>
                          {values.trBookType === 'Bank Book' ? (
                            <div className="col-md-6">
                              <label className="form-label branch-form-label">
                                Linked Bank <span className="req">*</span>
                              </label>
                              <Field
                                as="select"
                                name="linkedBankId"
                                className="form-select"
                                disabled={readOnly}
                              >
                                <option value="">Select bank</option>
                                {banks.map((item) => (
                                  <option key={item.bankId} value={item.bankId}>
                                    {item.bankCode} — {item.bankName}
                                  </option>
                                ))}
                              </Field>
                              <ErrorMessage
                                name="linkedBankId"
                                component="div"
                                className="text-danger small"
                              />
                            </div>
                          ) : null}
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Account Nature <span className="req">*</span>
                            </label>
                            <Field
                              name="accountNature"
                              className="form-control"
                              disabled
                              placeholder="Auto fetch"
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Opening Balance <span className="req">*</span>
                            </label>
                            <Field
                              name="openingBalance"
                              type="number"
                              className="form-control"
                              disabled={readOnly}
                            />
                            <ErrorMessage
                              name="openingBalance"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Opening Balance Type <span className="req">*</span>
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
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Opening Balance Date <span className="req">*</span>
                            </label>
                            <Field
                              name="openingBalanceDate"
                              type="date"
                              className="form-control"
                              disabled={readOnly}
                            />
                            <ErrorMessage
                              name="openingBalanceDate"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="branch-form-section">
                        <h6 className="branch-form-section-title">D. Book Settings</h6>
                        <div className="row g-3">
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Voucher Number Prefix
                            </label>
                            <Field
                              name="voucherNumberPrefix"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">Starting Number</label>
                            <Field
                              name="startingNumber"
                              type="number"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Number Reset Frequency
                            </label>
                            <Field
                              as="select"
                              name="numberResetFrequency"
                              className="form-select"
                              disabled={readOnly}
                            >
                              {NUMBER_RESET_FREQUENCIES.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </Field>
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">Display Order</label>
                            <Field
                              name="displayOrder"
                              type="number"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="autoNumberGeneration"
                              label="Auto Number Generation"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="allowBackdatedEntries"
                              label="Allow Backdated Entries"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <label className="form-label branch-form-label">
                              Backdate Limit Days
                            </label>
                            <Field
                              name="backdateLimitDays"
                              type="number"
                              className="form-control"
                              disabled={readOnly || !values.allowBackdatedEntries}
                            />
                            <ErrorMessage
                              name="backdateLimitDays"
                              component="div"
                              className="text-danger small"
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="requireNarration"
                              label="Require Narration"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="requireReferenceNumber"
                              label="Require Reference Number"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="allowManualEntry"
                              label="Allow Manual Entry"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="requireApproval"
                              label="Require Approval"
                              disabled={readOnly}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="branch-form-section">
                        <h6 className="branch-form-section-title">E. Access & Permissions</h6>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label branch-form-label">Allowed Roles</label>
                            <Field
                              as="select"
                              name="allowedRoleIds"
                              className="form-select"
                              multiple
                              disabled={readOnly}
                              value={values.allowedRoleIds}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                const selected = Array.from(e.target.selectedOptions).map(
                                  (option) => option.value
                                );
                                void setFieldValue('allowedRoleIds', selected);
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
                              name="allowedUserIds"
                              className="form-select"
                              multiple
                              disabled={readOnly}
                              value={values.allowedUserIds}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                const selected = Array.from(e.target.selectedOptions).map(
                                  (option) => option.value
                                );
                                void setFieldValue('allowedUserIds', selected);
                              }}
                            >
                              {users.map((item) => (
                                <option key={item.userID} value={item.userID}>
                                  {item.fullName}
                                </option>
                              ))}
                            </Field>
                          </div>
                          <div className="col-md-2">
                            <Toggle name="allowView" label="Allow View" disabled={readOnly} />
                          </div>
                          <div className="col-md-2">
                            <Toggle name="allowEntry" label="Allow Entry" disabled={readOnly} />
                          </div>
                          <div className="col-md-2">
                            <Toggle name="allowEdit" label="Allow Edit" disabled={readOnly} />
                          </div>
                          <div className="col-md-3">
                            <Toggle
                              name="allowApproval"
                              label="Allow Approval"
                              disabled={readOnly}
                            />
                          </div>
                          <div className="col-md-3">
                            <Toggle name="allowExport" label="Allow Export" disabled={readOnly} />
                          </div>
                        </div>
                      </div>

                      <div className="branch-form-actions">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={closePanel}
                        >
                          Close
                        </button>
                        {panelMode !== 'view' ? (
                          <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isSubmitting}
                          >
                            <Save size={16} className="me-1" />
                            {isSubmitting ? 'Saving…' : 'Save TR Book'}
                          </button>
                        ) : null}
                      </div>
                    </Form>
                  );
                }}
              </Formik>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
