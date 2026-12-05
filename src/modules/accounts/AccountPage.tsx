import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  WalletCards,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import {
  accountApi,
  emptyAccountForm,
  type AccountDetail,
  type AccountFormValues,
  type AccountListRecord,
} from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  accountName: Yup.string().trim().required('Account name is required'),
  accountGroupId: Yup.string().required('Account group is required'),
  accountType: Yup.string().required('Account type is required'),
  accountNature: Yup.string().required('Account nature is required'),
  status: Yup.string().required('Status is required'),
  branchIds: Yup.array().min(1, 'Select at least one branch'),
});

type PanelMode = 'create' | 'edit' | 'view';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      });

const isBankGroup = (group?: AccountGroupRecord | null) => {
  if (!group) return false;
  const text = `${group.groupName} ${group.accountType}`.toLowerCase();
  return text.includes('bank');
};

const toForm = (detail: AccountDetail): AccountFormValues => ({
  ...emptyAccountForm(),
  accountCode: detail.accountCode,
  accountName: detail.accountName,
  shortName: detail.shortName ?? '',
  accountGroupId: detail.accountGroupId ? String(detail.accountGroupId) : '',
  parentAccountId: detail.parentAccountId ? String(detail.parentAccountId) : '',
  accountType: detail.accountType,
  accountNature: detail.accountNature,
  description: detail.description ?? '',
  status: detail.status,
  openingBalance: String(detail.openingBalance ?? ''),
  openingBalanceType: detail.openingBalanceType || detail.accountNature,
  openingBalanceDate: detail.openingBalanceDate ?? '',
  allowTransactions: detail.allowTransactions,
  allowDirectPosting: detail.allowDirectPosting,
  reconciliationRequired: detail.reconciliationRequired,
  costCenterRequired: detail.costCenterRequired,
  branchApplicable: detail.branchApplicable,
  isSystemAccount: detail.isSystemAccount,
  bankName: detail.bank?.bankName ?? '',
  bankBranch: detail.bank?.bankBranch ?? '',
  accountHolderName: detail.bank?.accountHolderName ?? '',
  bankAccountNumber: '',
  ifscCode: detail.bank?.ifscCode ?? '',
  bankAccountType: detail.bank?.bankAccountType ?? 'Savings',
  upiId: detail.bank?.upiId ?? '',
  openingBankBalance:
    detail.bank?.openingBankBalance === null || detail.bank?.openingBankBalance === undefined
      ? ''
      : String(detail.bank.openingBankBalance),
  bankReconciliation: detail.bank?.bankReconciliation ?? true,
  gstApplicable: detail.tax.gstApplicable,
  gstin: detail.tax.gstin ?? '',
  panNumber: detail.tax.panNumber ?? '',
  tdsApplicable: detail.tax.tdsApplicable,
  tdsSection: detail.tax.tdsSection ?? '',
  taxRegistrationType: detail.tax.taxRegistrationType ?? '',
  branchIds: detail.branches.map((item) => String(item.branchId)),
  defaultBranchId: String(
    detail.branches.find((item) => item.isDefault)?.branchId ?? detail.branchId ?? ''
  ),
  allowBranchTransactions: detail.branches[0]?.allowBranchTransactions ?? true,
});

const buildPayload = (values: AccountFormValues) => ({
  accountCode: values.accountCode.trim() || null,
  accountName: values.accountName.trim(),
  shortName: values.shortName.trim() || null,
  accountGroupId: Number(values.accountGroupId),
  parentAccountId: values.parentAccountId ? Number(values.parentAccountId) : null,
  accountType: values.accountType,
  accountNature: values.accountNature,
  description: values.description.trim() || null,
  status: values.status,
  openingBalance: values.openingBalance ? Number(values.openingBalance) : 0,
  openingBalanceType: values.openingBalanceType || values.accountNature,
  openingBalanceDate: values.openingBalanceDate || null,
  allowTransactions: values.allowTransactions,
  allowDirectPosting: values.allowDirectPosting,
  reconciliationRequired: values.reconciliationRequired,
  costCenterRequired: values.costCenterRequired,
  branchApplicable: values.branchApplicable,
  isSystemAccount: values.isSystemAccount,
  bank: {
    bankName: values.bankName.trim() || null,
    bankBranch: values.bankBranch.trim() || null,
    accountHolderName: values.accountHolderName.trim() || null,
    bankAccountNumber: values.bankAccountNumber.trim() || null,
    ifscCode: values.ifscCode.trim() || null,
    bankAccountType: values.bankAccountType,
    upiId: values.upiId.trim() || null,
    openingBankBalance: values.openingBankBalance ? Number(values.openingBankBalance) : null,
    bankReconciliation: values.bankReconciliation,
  },
  tax: {
    gstApplicable: values.gstApplicable,
    gstin: values.gstin.trim() || null,
    panNumber: values.panNumber.trim() || null,
    tdsApplicable: values.tdsApplicable,
    tdsSection: values.tdsSection || null,
    taxRegistrationType: values.taxRegistrationType || null,
  },
  branchIds: values.branchIds.map(Number),
  defaultBranchId: values.defaultBranchId ? Number(values.defaultBranchId) : null,
  allowBranchTransactions: values.allowBranchTransactions,
  branchAccountCodes: Object.fromEntries(
    values.branchIds.map((branchId) => [
      branchId,
      values.accountCode.trim()
        ? `${values.accountCode.trim()}-${branchId}`
        : null,
    ])
  ),
});

export default function AccountPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<AccountListRecord[]>([]);
  const [groups, setGroups] = useState<AccountGroupRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterAccountType, setFilterAccountType] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterNature, setFilterNature] = useState('');
  const [filterRecon, setFilterRecon] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    groupId: '',
    accountType: '',
    branchId: '',
    nature: '',
    recon: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AccountDetail | null>(null);
  const pageSize = 20;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await accountApi.list({
        page,
        pageSize,
        search: query || undefined,
        accountGroupId: appliedFilters.groupId ? Number(appliedFilters.groupId) : undefined,
        accountType: appliedFilters.accountType || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        accountNature: appliedFilters.nature || undefined,
        reconciliationStatus: appliedFilters.recon || undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load accounts.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, branchResult, accountResult] = await Promise.all([
        accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        branchApi.list({ page: 1, pageSize: 100 }),
        accountApi.list({ page: 1, pageSize: 100, status: 'Active' }),
      ]);
      setGroups(groupResult.data.filter((group) => group.allowLedgerCreation));
      setBranches(branchResult.data);
      setAccounts(accountResult.data);
    } catch {
      setGroups([]);
      setBranches([]);
      setAccounts([]);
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

  const ledgerGroups = useMemo(
    () => groups.filter((group) => group.allowLedgerCreation),
    [groups]
  );

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: AccountListRecord) => {
    try {
      const detail = await accountApi.get(record.accountId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account.'
      );
    }
  };

  const openView = async (record: AccountListRecord) => {
    try {
      const detail = await accountApi.get(record.accountId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: AccountListRecord) => {
    if (record.status === 'Inactive' || record.isSystemAccount) return;
    if (!window.confirm(`Deactivate account "${record.accountName}"?`)) return;
    try {
      await accountApi.deactivate(record.accountId);
      await loadRecords();
      await loadLookups();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate account.'
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      groupId: filterGroupId,
      accountType: filterAccountType,
      branchId: filterBranchId,
      nature: filterNature,
      recon: filterRecon,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterGroupId('');
    setFilterAccountType('');
    setFilterBranchId('');
    setFilterNature('');
    setFilterRecon('');
    setFilterStatus('');
    setAppliedFilters({
      groupId: '',
      accountType: '',
      branchId: '',
      nature: '',
      recon: '',
      status: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyAccountForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Account' : panelMode === 'edit' ? 'Edit Account' : 'Add Account';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Accounts</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Ledger accounts, bank details, tax settings and branch mapping
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Account"
            aria-label="Add Account"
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
            <label className="form-label small mb-1">Account Group</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All</option>
              {groups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupName}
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
              <option value="Asset">Asset</option>
              <option value="Liability">Liability</option>
              <option value="Income">Income</option>
              <option value="Expense">Expense</option>
              <option value="Assets">Assets</option>
              <option value="Liabilities">Liabilities</option>
              <option value="Expenses">Expenses</option>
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
          <div className="col-md-1">
            <label className="form-label small mb-1">Nature</label>
            <select
              className="form-select"
              value={filterNature}
              onChange={(event) => setFilterNature(event.target.value)}
            >
              <option value="">All</option>
              <option value="Debit">Debit</option>
              <option value="Credit">Credit</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Reconciliation</label>
            <select
              className="form-select"
              value={filterRecon}
              onChange={(event) => setFilterRecon(event.target.value)}
            >
              <option value="">All</option>
              <option value="Required">Required</option>
              <option value="Not Required">Not Required</option>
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
                <th>Account Code</th>
                <th>Account Name</th>
                <th>Account Group</th>
                <th>Account Type</th>
                <th>Nature</th>
                <th>Branch</th>
                <th>Opening Balance</th>
                <th>Current Balance</th>
                <th>Reconciliation</th>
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
                    No accounts found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.accountId}>
                    <td>
                      {record.accountCode}
                      {record.isSystemAccount ? (
                        <span className="badge text-bg-secondary ms-1">System</span>
                      ) : null}
                    </td>
                    <td>{record.accountName}</td>
                    <td>{record.accountGroupName ?? '-'}</td>
                    <td>{record.accountType}</td>
                    <td>{record.accountNature}</td>
                    <td>{record.branchName ?? '-'}</td>
                    <td>
                      {money(record.openingBalance)} {record.openingBalanceType}
                    </td>
                    <td>{money(record.currentBalance)}</td>
                    <td>{record.reconciliationRequired ? 'Required' : 'Not Required'}</td>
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
                          disabled={record.status === 'Inactive' || record.isSystemAccount}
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
              <WalletCards size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic, Configuration, Bank, Tax, Branch Mapping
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
              if (values.gstApplicable && !values.gstin.trim()) {
                helpers.setFieldError('gstin', 'GSTIN is required');
                helpers.setSubmitting(false);
                return;
              }
              if (values.tdsApplicable && !values.tdsSection) {
                helpers.setFieldError('tdsSection', 'TDS section is required');
                helpers.setSubmitting(false);
                return;
              }
              try {
                const payload = buildPayload(values);
                if (panelMode === 'edit' && editing) {
                  await accountApi.update(editing.accountId, {
                    ...payload,
                    isSystemAccount: editing.isSystemAccount,
                  });
                } else {
                  await accountApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
                await loadLookups();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save account.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const selectedGroup =
                ledgerGroups.find((group) => String(group.groupId) === values.accountGroupId) ??
                null;
              const showBank = isBankGroup(selectedGroup);
              const showOpeningFields = Boolean(values.openingBalance);
              const readOnly = panelMode === 'view';
              const systemLocked = Boolean(editing?.isSystemAccount);

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}
                  {systemLocked && panelMode === 'edit' ? (
                    <div className="alert alert-warning py-2">
                      System accounts keep core identity protected. Configuration and mapping can
                      still be updated.
                    </div>
                  ) : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Code <span className="req">*</span>
                        </label>
                        <Field
                          name="accountCode"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Account Name <span className="req">*</span>
                        </label>
                        <Field
                          name="accountName"
                          className="form-control"
                          disabled={readOnly || systemLocked}
                        />
                        <ErrorMessage name="accountName" component="div" className="text-danger small" />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Short Name</label>
                        <Field name="shortName" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Account Group <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="accountGroupId"
                          className="form-select"
                          disabled={readOnly || systemLocked}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const groupId = event.target.value;
                            await setFieldValue('accountGroupId', groupId);
                            const group = ledgerGroups.find(
                              (item) => String(item.groupId) === groupId
                            );
                            if (group) {
                              await setFieldValue('accountType', group.accountType);
                              await setFieldValue('accountNature', group.normalBalance);
                              await setFieldValue('openingBalanceType', group.normalBalance);
                              if (isBankGroup(group)) {
                                await setFieldValue('reconciliationRequired', true);
                              }
                            }
                          }}
                        >
                          <option value="">Select</option>
                          {ledgerGroups.map((group) => (
                            <option key={group.groupId} value={group.groupId}>
                              {group.groupCode} — {group.groupName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="accountGroupId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Parent Account</label>
                        <Field
                          as="select"
                          name="parentAccountId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {accounts
                            .filter((account) => !editing || account.accountId !== editing.accountId)
                            .map((account) => (
                              <option key={account.accountId} value={account.accountId}>
                                {account.accountCode} — {account.accountName}
                              </option>
                            ))}
                        </Field>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Account Type</label>
                        <Field name="accountType" className="form-control" disabled />
                        <small className="text-muted">Auto from account group</small>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Account Nature</label>
                        <Field name="accountNature" className="form-control" disabled />
                        <small className="text-muted">Auto Debit / Credit</small>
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
                    <h6 className="branch-form-section-title">B. Account Configuration</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Opening Balance</label>
                        <Field
                          name="openingBalance"
                          className="form-control"
                          disabled={readOnly}
                          onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                            await setFieldValue('openingBalance', event.target.value);
                            if (event.target.value && !values.openingBalanceType) {
                              await setFieldValue('openingBalanceType', values.accountNature);
                            }
                          }}
                        />
                      </div>
                      {showOpeningFields ? (
                        <>
                          <div className="col-md-4">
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
                          <div className="col-md-4">
                            <label className="form-label branch-form-label">
                              Opening Balance Date
                            </label>
                            <Field
                              type="date"
                              name="openingBalanceDate"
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
                            name="allowTransactions"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Allow Transactions</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="allowDirectPosting"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Allow Direct Posting</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="reconciliationRequired"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Reconciliation Required</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="costCenterRequired"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Cost Center Required</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="branchApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Branch Applicable</label>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch">
                          <Field type="checkbox" name="isSystemAccount" className="form-check-input" disabled />
                          <label className="form-check-label">Is System Account</label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {showBank ? (
                    <div className="branch-form-section">
                      <h6 className="branch-form-section-title">C. Bank Details</h6>
                      <div className="row g-3">
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">
                            Bank Name <span className="req">*</span>
                          </label>
                          <Field name="bankName" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Bank Branch</label>
                          <Field name="bankBranch" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">
                            Account Holder Name <span className="req">*</span>
                          </label>
                          <Field
                            name="accountHolderName"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">
                            Bank Account Number <span className="req">*</span>
                          </label>
                          <Field
                            name="bankAccountNumber"
                            className="form-control"
                            disabled={readOnly}
                            placeholder={editing?.bank?.bankAccountNumberMasked ?? ''}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">
                            IFSC Code <span className="req">*</span>
                          </label>
                          <Field name="ifscCode" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">
                            Account Type <span className="req">*</span>
                          </label>
                          <Field
                            as="select"
                            name="bankAccountType"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="Savings">Savings</option>
                            <option value="Current">Current</option>
                            <option value="OD">OD</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">UPI ID</label>
                          <Field name="upiId" className="form-control" disabled={readOnly} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">Opening Bank Balance</label>
                          <Field
                            name="openingBankBalance"
                            className="form-control"
                            disabled={readOnly}
                          />
                        </div>
                        <div className="col-md-4 d-flex align-items-end">
                          <div className="form-check form-switch">
                            <Field
                              type="checkbox"
                              name="bankReconciliation"
                              className="form-check-input"
                              disabled={readOnly}
                            />
                            <label className="form-check-label">Bank Reconciliation</label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">D. Tax & Compliance Details</h6>
                    <div className="row g-3">
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="gstApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">GST Applicable</label>
                        </div>
                      </div>
                      {values.gstApplicable ? (
                        <div className="col-md-3">
                          <label className="form-label branch-form-label">GSTIN</label>
                          <Field name="gstin" className="form-control" disabled={readOnly} />
                          <ErrorMessage name="gstin" component="div" className="text-danger small" />
                        </div>
                      ) : null}
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">PAN Number</label>
                        <Field name="panNumber" className="form-control" disabled={readOnly} />
                      </div>
                      <div className="col-md-3">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="tdsApplicable"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">TDS Applicable</label>
                        </div>
                      </div>
                      {values.tdsApplicable ? (
                        <div className="col-md-4">
                          <label className="form-label branch-form-label">TDS Section</label>
                          <Field
                            as="select"
                            name="tdsSection"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="">Select</option>
                            <option value="194A">194A</option>
                            <option value="194C">194C</option>
                            <option value="194H">194H</option>
                            <option value="194J">194J</option>
                            <option value="Other">Other</option>
                          </Field>
                          <ErrorMessage
                            name="tdsSection"
                            component="div"
                            className="text-danger small"
                          />
                        </div>
                      ) : null}
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Tax Registration Type</label>
                        <Field
                          as="select"
                          name="taxRegistrationType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select</option>
                          <option value="Regular">Regular</option>
                          <option value="Composition">Composition</option>
                          <option value="Unregistered">Unregistered</option>
                        </Field>
                      </div>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">E. Branch Mapping</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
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
                            if (!selected.includes(values.defaultBranchId)) {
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
                        <small className="text-muted">Hold Ctrl/Cmd to multi-select</small>
                      </div>
                      <div className="col-md-3">
                        <label className="form-label branch-form-label">Default Branch</label>
                        <Field
                          as="select"
                          name="defaultBranchId"
                          className="form-select"
                          disabled={readOnly || values.branchIds.length === 0}
                        >
                          <option value="">Select</option>
                          {branches
                            .filter((branch) => values.branchIds.includes(String(branch.branchID)))
                            .map((branch) => (
                              <option key={branch.branchID} value={branch.branchID}>
                                {branch.branchName}
                              </option>
                            ))}
                        </Field>
                      </div>
                      <div className="col-md-3 d-flex align-items-end">
                        <div className="form-check form-switch">
                          <Field
                            type="checkbox"
                            name="allowBranchTransactions"
                            className="form-check-input"
                            disabled={readOnly}
                          />
                          <label className="form-check-label">Allow Branch Transactions</label>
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
                        {isSubmitting ? 'Saving...' : 'Save Account'}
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
