import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Eye, Pencil, Plus, Power, Save, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Yup from 'yup';
import {
  accountsPostingApi,
  emptyAccountsPostingForm,
  type AccountsPostingFormValues,
  type AccountsPostingLookups,
  type AccountsPostingRecord,
} from '../../../services/accountsPostingService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const schema = Yup.object({
  postingName: Yup.string().trim().required('Posting name is required').max(150),
  transactionType: Yup.string().required('Transaction type is required'),
  debitAccountId: Yup.string().required('Debit account is required'),
  creditAccountId: Yup.string().required('Credit account is required'),
  branchId: Yup.string().required('Branch is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required(),
});

type PanelMode = 'create' | 'edit' | 'view';

export default function AccountsPostingPage() {
  const [records, setRecords] = useState<AccountsPostingRecord[]>([]);
  const [lookups, setLookups] = useState<AccountsPostingLookups>({
    transactionTypes: [],
    accounts: [],
    branches: [],
    chitGroups: [],
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<AccountsPostingRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await accountsPostingApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load accounts posting.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async () => {
    try {
      setLookups(await accountsPostingApi.lookups());
    } catch {
      setLookups({ transactionTypes: [], accounts: [], branches: [], chitGroups: [] });
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  const filteredGroups = useMemo(() => {
    if (!editing && !panelOpen) return lookups.chitGroups;
    return lookups.chitGroups;
  }, [lookups.chitGroups, editing, panelOpen]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: AccountsPostingRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: AccountsPostingRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: AccountsPostingRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate posting "${record.postingName}"?`)) return;
    try {
      await accountsPostingApi.deactivate(record.postingId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate posting.'
      );
    }
  };

  const initialValues: AccountsPostingFormValues = editing
    ? {
        postingName: editing.postingName,
        transactionType: editing.transactionType,
        debitAccountId: String(editing.debitAccountId),
        creditAccountId: String(editing.creditAccountId),
        branchId: String(editing.branchId),
        chitGroupId: editing.chitGroupId ? String(editing.chitGroupId) : '',
        effectiveFrom: editing.effectiveFrom ?? '',
        status: editing.status,
        remarks: editing.remarks ?? '',
      }
    : emptyAccountsPostingForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Accounts Posting'
      : panelMode === 'edit'
        ? 'Edit Accounts Posting'
        : 'Add Accounts Posting';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Accounts Posting</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Map debit and credit ledger accounts by transaction type
          </p>
        </div>
        <div className="page-header-actions">
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search postings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1);
                  setQuery(search.trim());
                }
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setPage(1);
              setQuery(search.trim());
            }}
          >
            Search
          </button>
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Posting"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Posting Name</th>
                <th>Transaction Type</th>
                <th>Debit Account</th>
                <th>Credit Account</th>
                <th>Branch</th>
                <th>Effective From</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No account postings found.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.postingId}>
                    <td className="fw-semibold">{record.postingName}</td>
                    <td>{record.transactionType}</td>
                    <td>
                      {record.debitAccountCode} — {record.debitAccountName}
                    </td>
                    <td>
                      {record.creditAccountCode} — {record.creditAccountName}
                    </td>
                    <td>{record.branchName || '-'}</td>
                    <td>{record.effectiveFrom || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.status === 'Active' ? 'text-bg-success' : 'text-bg-secondary'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => openView(record)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => openEdit(record)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Deactivate"
                          disabled={record.status === 'Inactive'}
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
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <div className="text-muted small">
          Page {page} of {totalPages} · {total} total
        </div>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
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

      {panelOpen ? <div className="offcanvas-backdrop fade show" onClick={closePanel} /> : null}
      <div
        className={`offcanvas offcanvas-end branch-offcanvas${panelOpen ? ' show' : ''}`}
        tabIndex={-1}
      >
        <div className="offcanvas-header">
          <h5 className="offcanvas-title">{panelTitle}</h5>
          <button type="button" className="btn-close" onClick={closePanel} aria-label="Close" />
        </div>
        <div className="offcanvas-body">
          <Formik
            initialValues={initialValues}
            validationSchema={schema}
            enableReinitialize
            onSubmit={async (values, helpers) => {
              const payload = {
                postingName: values.postingName.trim(),
                transactionType: values.transactionType,
                debitAccountId: Number(values.debitAccountId),
                creditAccountId: Number(values.creditAccountId),
                branchId: Number(values.branchId),
                chitGroupId: values.chitGroupId || null,
                effectiveFrom: values.effectiveFrom || null,
                status: values.status,
                remarks: values.remarks.trim() || null,
              };
              try {
                if (editing) await accountsPostingApi.update(editing.postingId, payload);
                else await accountsPostingApi.create(payload);
                closePanel();
                await loadRecords();
              } catch (err: unknown) {
                setError(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save posting.'
                );
              } finally {
                helpers.setSubmitting(false);
              }
            }}
          >
            {({ values, isSubmitting }) => (
              <Form>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Posting Name <span className="req">*</span>
                    </label>
                    <Field name="postingName" className="form-control" disabled={readOnly} />
                    <ErrorMessage name="postingName" component="div" className="text-danger small" />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Transaction Type <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="transactionType"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {lookups.transactionTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Debit Account <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="debitAccountId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select debit account</option>
                      {lookups.accounts.map((account) => (
                        <option key={account.accountId} value={String(account.accountId)}>
                          {account.accountCode} — {account.accountName}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="debitAccountId"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Credit Account <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      name="creditAccountId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select credit account</option>
                      {lookups.accounts.map((account) => (
                        <option key={account.accountId} value={String(account.accountId)}>
                          {account.accountCode} — {account.accountName}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage
                      name="creditAccountId"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Branch <span className="req">*</span>
                    </label>
                    <Field as="select" name="branchId" className="form-select" disabled={readOnly}>
                      <option value="">Select branch</option>
                      {lookups.branches.map((branch) => (
                        <option key={branch.branchId} value={String(branch.branchId)}>
                          {branch.branchCode} — {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    <ErrorMessage name="branchId" component="div" className="text-danger small" />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Chit Group</label>
                    <Field as="select" name="chitGroupId" className="form-select" disabled={readOnly}>
                      <option value="">Optional</option>
                      {filteredGroups
                        .filter(
                          (group) =>
                            !values.branchId ||
                            !group.branchId ||
                            String(group.branchId) === values.branchId
                        )
                        .map((group) => (
                          <option key={group.chitGroupId} value={String(group.chitGroupId)}>
                            {group.groupCode} — {group.groupName}
                          </option>
                        ))}
                    </Field>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Effective From</label>
                    <Field
                      type="date"
                      name="effectiveFrom"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Status</label>
                    <Field as="select" name="status" className="form-select" disabled={readOnly}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </Field>
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Remarks</label>
                    <Field
                      as="textarea"
                      name="remarks"
                      className="form-control"
                      rows={3}
                      disabled={readOnly}
                    />
                  </div>
                </div>

                {!readOnly ? (
                  <div className="d-flex justify-content-end gap-2 mt-4">
                    <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                      <X size={16} className="me-1" />
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      <Save size={16} className="me-1" />
                      {isSubmitting ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                ) : null}
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
}
