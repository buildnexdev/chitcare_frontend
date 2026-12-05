import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Layers3,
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
  emptyAccountGroupForm,
  GROUP_NATURES,
  PRIMARY_GROUPS,
  resolveNormalBalance,
  type AccountGroupFormValues,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  groupName: Yup.string().trim().required('Group name is required'),
  primaryGroup: Yup.string().required('Primary group is required'),
  groupNature: Yup.string().required('Group nature is required'),
  accountType: Yup.string().trim().required('Account type is required'),
  status: Yup.string().required('Status is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

const toForm = (record: AccountGroupRecord): AccountGroupFormValues => ({
  ...emptyAccountGroupForm(),
  groupCode: record.groupCode,
  groupName: record.groupName,
  shortName: record.shortName ?? '',
  parentGroupId: record.parentGroupId ? String(record.parentGroupId) : '',
  primaryGroup: record.primaryGroup,
  groupNature: record.groupNature,
  description: record.description ?? '',
  status: record.status,
  accountType: record.accountType,
  normalBalance: record.normalBalance,
  balanceSheetGroupId: record.balanceSheetGroupId ? String(record.balanceSheetGroupId) : '',
  profitLossGroupId: record.profitLossGroupId ? String(record.profitLossGroupId) : '',
  allowLedgerCreation: record.allowLedgerCreation,
  allowSubGroupCreation: record.allowSubGroupCreation,
  branchApplicable: record.branchApplicable,
  isSystemGroup: record.isSystemGroup,
  branchId: record.branchId ? String(record.branchId) : '',
  displayOrder: record.displayOrder === null ? '' : String(record.displayOrder),
  openingBalanceAllowed: record.openingBalanceAllowed,
  budgetApplicable: record.budgetApplicable,
  costCenterRequired: record.costCenterRequired,
  narrationRequired: record.narrationRequired,
  remarks: record.remarks ?? '',
});

const buildPayload = (values: AccountGroupFormValues) => ({
  groupCode: values.groupCode.trim() || null,
  groupName: values.groupName.trim(),
  shortName: values.shortName.trim() || null,
  parentGroupId: values.parentGroupId ? Number(values.parentGroupId) : null,
  primaryGroup: values.primaryGroup,
  groupNature: values.groupNature,
  description: values.description.trim() || null,
  status: values.status,
  accountType: values.accountType.trim(),
  normalBalance: values.normalBalance || resolveNormalBalance(values.groupNature),
  balanceSheetGroupId: values.balanceSheetGroupId ? Number(values.balanceSheetGroupId) : null,
  profitLossGroupId: values.profitLossGroupId ? Number(values.profitLossGroupId) : null,
  allowLedgerCreation: values.allowLedgerCreation,
  allowSubGroupCreation: values.allowSubGroupCreation,
  branchApplicable: values.branchApplicable,
  isSystemGroup: values.isSystemGroup,
  branchId: values.branchId ? Number(values.branchId) : null,
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
  openingBalanceAllowed: values.openingBalanceAllowed,
  budgetApplicable: values.budgetApplicable,
  costCenterRequired: values.costCenterRequired,
  narrationRequired: values.narrationRequired,
  remarks: values.remarks.trim() || null,
});

export default function AccountGroupPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<AccountGroupRecord[]>([]);
  const [allGroups, setAllGroups] = useState<AccountGroupRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterPrimaryGroup, setFilterPrimaryGroup] = useState('');
  const [filterGroupNature, setFilterGroupNature] = useState('');
  const [filterParentGroupId, setFilterParentGroupId] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    primaryGroup: '',
    groupNature: '',
    parentGroupId: '',
    branchId: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AccountGroupRecord | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await accountGroupApi.list({
        page,
        pageSize,
        search: query || undefined,
        primaryGroup: appliedFilters.primaryGroup || undefined,
        groupNature: appliedFilters.groupNature || undefined,
        parentGroupId: appliedFilters.parentGroupId
          ? Number(appliedFilters.parentGroupId)
          : undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account groups.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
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

  const parentOptions = useMemo(
    () => allGroups.filter((group) => group.allowSubGroupCreation),
    [allGroups]
  );

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = async (record: AccountGroupRecord) => {
    try {
      const detail = await accountGroupApi.get(record.groupId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account group.'
      );
    }
  };

  const openView = async (record: AccountGroupRecord) => {
    try {
      const detail = await accountGroupApi.get(record.groupId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load account group.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: AccountGroupRecord) => {
    if (record.status === 'Inactive' || record.isSystemGroup) return;
    if (!window.confirm(`Deactivate account group "${record.groupName}"?`)) return;
    try {
      await accountGroupApi.deactivate(record.groupId);
      await loadRecords();
      await loadLookups();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate account group.'
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      primaryGroup: filterPrimaryGroup,
      groupNature: filterGroupNature,
      parentGroupId: filterParentGroupId,
      branchId: filterBranchId,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterPrimaryGroup('');
    setFilterGroupNature('');
    setFilterParentGroupId('');
    setFilterBranchId('');
    setFilterStatus('');
    setAppliedFilters({
      primaryGroup: '',
      groupNature: '',
      parentGroupId: '',
      branchId: '',
      status: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyAccountGroupForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Account Group'
      : panelMode === 'edit'
        ? 'Edit Account Group'
        : 'Add Account Group';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Account Groups</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Chart of accounts hierarchy and accounting configuration
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Account Group"
            aria-label="Add Account Group"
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
            <label className="form-label small mb-1">Primary Group</label>
            <select
              className="form-select"
              value={filterPrimaryGroup}
              onChange={(event) => setFilterPrimaryGroup(event.target.value)}
            >
              <option value="">All</option>
              {PRIMARY_GROUPS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Group Nature</label>
            <select
              className="form-select"
              value={filterGroupNature}
              onChange={(event) => setFilterGroupNature(event.target.value)}
            >
              <option value="">All</option>
              {GROUP_NATURES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Parent Group</label>
            <select
              className="form-select"
              value={filterParentGroupId}
              onChange={(event) => setFilterParentGroupId(event.target.value)}
            >
              <option value="">All</option>
              {allGroups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupName}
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
                <th>Group Code</th>
                <th>Group Name</th>
                <th>Parent Group</th>
                <th>Primary Group</th>
                <th>Group Nature</th>
                <th>Ledger Count</th>
                <th>Sub Group Count</th>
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
                    No account groups found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.groupId}>
                    <td>
                      {record.groupCode}
                      {record.isSystemGroup ? (
                        <span className="badge text-bg-secondary ms-1">System</span>
                      ) : null}
                    </td>
                    <td>{record.groupName}</td>
                    <td>{record.parentGroupName ?? '-'}</td>
                    <td>{record.primaryGroup}</td>
                    <td>{record.groupNature}</td>
                    <td>{record.ledgerCount}</td>
                    <td>{record.subGroupCount}</td>
                    <td>{record.branchName ?? (record.branchApplicable ? 'All' : '-')}</td>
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
                          disabled={record.status === 'Inactive' || record.isSystemGroup}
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
              <Layers3 size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic Details, Accounting Configuration, Additional Settings
            </small>
          </div>
          <button type="button" className="btn-close" onClick={closePanel} aria-label="Close" />
        </div>

        <div className="offcanvas-body">
          {editing?.isSystemGroup && panelMode === 'edit' ? (
            <div className="alert alert-warning py-2">
              System groups are controlled by the chart of accounts seed. Core fields are read-only;
              status and display settings can still be reviewed.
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
                  if (editing.isSystemGroup) {
                    // Limited update for system groups
                    await accountGroupApi.update(editing.groupId, {
                      ...payload,
                      isSystemGroup: true,
                      groupCode: editing.groupCode,
                      primaryGroup: editing.primaryGroup,
                      groupNature: editing.groupNature,
                    });
                  } else {
                    await accountGroupApi.update(editing.groupId, payload);
                  }
                } else {
                  await accountGroupApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
                await loadLookups();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save account group.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => (
              <Form className="branch-form">
                {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">A. Basic Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Group Code <span className="req">*</span>
                      </label>
                      <Field
                        name="groupCode"
                        className="form-control"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                        placeholder="Auto generate if blank"
                      />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">
                        Group Name <span className="req">*</span>
                      </label>
                      <Field
                        name="groupName"
                        className="form-control"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                      />
                      <ErrorMessage name="groupName" component="div" className="text-danger small" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Short Name</label>
                      <Field
                        name="shortName"
                        className="form-control"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Parent Group</label>
                      <Field
                        as="select"
                        name="parentGroupId"
                        className="form-select"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                      >
                        <option value="">None</option>
                        {parentOptions
                          .filter((group) => !editing || group.groupId !== editing.groupId)
                          .map((group) => (
                            <option key={group.groupId} value={group.groupId}>
                              {group.groupCode} — {group.groupName}
                            </option>
                          ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Primary Group <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="primaryGroup"
                        className="form-select"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                        onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                          const value = event.target.value;
                          await setFieldValue('primaryGroup', value);
                          if (!values.accountType) {
                            await setFieldValue('accountType', value);
                          }
                        }}
                      >
                        {PRIMARY_GROUPS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Group Nature <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="groupNature"
                        className="form-select"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                        onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                          const value = event.target.value;
                          await setFieldValue('groupNature', value);
                          await setFieldValue('normalBalance', resolveNormalBalance(value));
                        }}
                      >
                        {GROUP_NATURES.map((item) => (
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
                        disabled={panelMode === 'view'}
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
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                      />
                    </div>
                  </div>
                </div>

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">B. Accounting Configuration</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Account Type <span className="req">*</span>
                      </label>
                      <Field
                        name="accountType"
                        className="form-control"
                        disabled={panelMode === 'view' || Boolean(editing?.isSystemGroup)}
                      />
                      <ErrorMessage name="accountType" component="div" className="text-danger small" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Normal Balance</label>
                      <Field name="normalBalance" className="form-control" disabled />
                      <small className="text-muted">Auto from group nature</small>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Branch</label>
                      <Field
                        as="select"
                        name="branchId"
                        className="form-select"
                        disabled={panelMode === 'view'}
                      >
                        <option value="">All / Global</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={branch.branchID}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Balance Sheet Group</label>
                      <Field
                        as="select"
                        name="balanceSheetGroupId"
                        className="form-select"
                        disabled={panelMode === 'view'}
                      >
                        <option value="">None</option>
                        {allGroups
                          .filter(
                            (group) =>
                              group.primaryGroup === 'Assets' ||
                              group.primaryGroup === 'Liabilities' ||
                              group.primaryGroup === 'Capital'
                          )
                          .map((group) => (
                            <option key={group.groupId} value={group.groupId}>
                              {group.groupName}
                            </option>
                          ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Profit & Loss Group</label>
                      <Field
                        as="select"
                        name="profitLossGroupId"
                        className="form-select"
                        disabled={panelMode === 'view'}
                      >
                        <option value="">None</option>
                        {allGroups
                          .filter(
                            (group) =>
                              group.primaryGroup === 'Income' || group.primaryGroup === 'Expenses'
                          )
                          .map((group) => (
                            <option key={group.groupId} value={group.groupId}>
                              {group.groupName}
                            </option>
                          ))}
                      </Field>
                    </div>
                    <div className="col-md-3">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="allowLedgerCreation"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Allow Ledger Creation</label>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="allowSubGroupCreation"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Allow Sub Group Creation</label>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="branchApplicable"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Branch Applicable</label>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="isSystemGroup"
                          className="form-check-input"
                          disabled
                        />
                        <label className="form-check-label">Is System Group</label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="branch-form-section">
                  <h6 className="branch-form-section-title">C. Additional Settings</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Display Order</label>
                      <Field
                        name="displayOrder"
                        className="form-control"
                        disabled={panelMode === 'view'}
                      />
                    </div>
                    <div className="col-md-4">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="openingBalanceAllowed"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Opening Balance Allowed</label>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="form-check form-switch mt-4">
                        <Field
                          type="checkbox"
                          name="budgetApplicable"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Budget Applicable</label>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="form-check form-switch">
                        <Field
                          type="checkbox"
                          name="costCenterRequired"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Cost Center Required</label>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="form-check form-switch">
                        <Field
                          type="checkbox"
                          name="narrationRequired"
                          className="form-check-input"
                          disabled={panelMode === 'view'}
                        />
                        <label className="form-check-label">Narration Required</label>
                      </div>
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Remarks</label>
                      <Field
                        as="textarea"
                        name="remarks"
                        className="form-control"
                        rows={2}
                        disabled={panelMode === 'view'}
                      />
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
                      {isSubmitting ? 'Saving...' : 'Save Account Group'}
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
            )}
          </Formik>
        </div>
      </div>
      {panelOpen ? <div className="offcanvas-backdrop fade show" onClick={closePanel} /> : null}
    </div>
  );
}
