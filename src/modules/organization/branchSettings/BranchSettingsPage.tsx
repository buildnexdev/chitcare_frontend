import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Eye,
  Pencil,
  Save,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Yup from 'yup';
import {
  branchSettingsApi,
  emptyBranchSettingsForm,
  type AccountOption,
  type BranchSettingsFormValues,
  type BranchSettingsRecord,
  type FinancialYearOption,
} from '../../../services/branchSettingsService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const settingsSchema = Yup.object({
  currency: Yup.string().trim().required('Currency is required').max(10),
  dateFormat: Yup.string().trim().max(20).nullable(),
  timezone: Yup.string().trim().max(50).nullable(),
  backdateLimitDays: Yup.number()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .integer('Enter whole days')
    .nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

type PanelMode = 'view' | 'edit';

export default function BranchSettingsPage() {
  const [records, setRecords] = useState<BranchSettingsRecord[]>([]);
  const [financialYears, setFinancialYears] = useState<FinancialYearOption[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('edit');
  const [editing, setEditing] = useState<BranchSettingsRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await branchSettingsApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load branch settings.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async () => {
    try {
      const result = await branchSettingsApi.lookups();
      setFinancialYears(result.financialYears);
      setAccounts(result.accounts);
    } catch {
      setFinancialYears([]);
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  const openPanel = async (record: BranchSettingsRecord, mode: PanelMode) => {
    try {
      const full = await branchSettingsApi.get(record.branchId);
      setEditing(full);
      setPanelMode(mode);
      setPanelOpen(true);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load branch settings.';
      setError(message);
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('edit');
  };

  const cashAccounts = useMemo(
    () => accounts.filter((item) => item.accountType.toLowerCase() === 'cash'),
    [accounts]
  );
  const bankAccounts = useMemo(
    () => accounts.filter((item) => item.accountType.toLowerCase() === 'bank'),
    [accounts]
  );
  const collectionAccounts = useMemo(
    () =>
      accounts.filter((item) => {
        const type = item.accountType.toLowerCase();
        return type === 'collection' || type === 'cash' || type === 'bank';
      }),
    [accounts]
  );

  const initialValues: BranchSettingsFormValues = editing
    ? {
        financialYearId: editing.financialYearId ? String(editing.financialYearId) : '',
        dateFormat: editing.dateFormat ?? 'DD/MM/YYYY',
        currency: editing.currency ?? 'INR',
        timezone: editing.timezone ?? 'Asia/Kolkata',
        defaultCashAccountId: editing.defaultCashAccountId
          ? String(editing.defaultCashAccountId)
          : '',
        defaultBankAccountId: editing.defaultBankAccountId
          ? String(editing.defaultBankAccountId)
          : '',
        voucherPrefix: editing.voucherPrefix ?? 'VCH',
        receiptPrefix: editing.receiptPrefix ?? 'RCP',
        invoicePrefix: editing.invoicePrefix ?? 'INV',
        collectionMode: editing.collectionMode ?? 'Cash',
        collectionAccountId: editing.collectionAccountId
          ? String(editing.collectionAccountId)
          : '',
        allowBackdatedEntries: Boolean(editing.allowBackdatedEntries),
        backdateLimitDays:
          editing.backdateLimitDays === null || editing.backdateLimitDays === undefined
            ? ''
            : String(editing.backdateLimitDays),
        defaultAuctionMode: editing.defaultAuctionMode ?? '',
        defaultAuctionDay: editing.defaultAuctionDay ?? '',
        status: editing.hasSettings ? editing.status : 'Active',
      }
    : emptyBranchSettingsForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Branch Settings' : 'Edit Branch Settings';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Branch-wise Settings</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Configure financial year, accounts, and collection defaults per branch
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
              placeholder="Search branches..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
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
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Branch Name</th>
                <th>Financial Year</th>
                <th>Currency</th>
                <th>Cash Account</th>
                <th>Bank Account</th>
                <th>Collection Mode</th>
                <th>Backdated Entries</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    No branches found. Add a branch first.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.branchId}>
                    <td>
                      <div className="fw-semibold">{record.branchName || '-'}</div>
                      {record.branchCode && (
                        <div className="small text-muted">{record.branchCode}</div>
                      )}
                    </td>
                    <td>{record.financialYearName || '-'}</td>
                    <td>{record.currency || '-'}</td>
                    <td>{record.defaultCashAccountName || '-'}</td>
                    <td>{record.defaultBankAccountName || '-'}</td>
                    <td>{record.collectionMode || '-'}</td>
                    <td>{record.hasSettings ? (record.allowBackdatedEntries ? 'Yes' : 'No') : '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.hasSettings && record.status === 'Active'
                            ? 'text-bg-success'
                            : 'text-bg-secondary'
                        }`}
                      >
                        {record.hasSettings ? record.status : 'Not configured'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => {
                            void openPanel(record, 'view');
                          }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => {
                            void openPanel(record, 'edit');
                          }}
                        >
                          <Pencil size={14} />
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
        <span className="text-muted small">
          Showing {records.length} of {total} branches
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>

      {panelOpen && <div className="offcanvas-backdrop fade show" onClick={closePanel} />}

      <div
        className={`offcanvas offcanvas-end branch-offcanvas${panelOpen ? ' show' : ''}`}
        tabIndex={-1}
        aria-labelledby="branchSettingsOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <Settings2 size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="branchSettingsOffcanvasLabel">
                {panelTitle}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {editing?.branchName || 'Branch'}
                {editing?.branchCode ? ` (${editing.branchCode})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-light branch-offcanvas-close"
            onClick={closePanel}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={settingsSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly || !editing) return;
            try {
              await branchSettingsApi.save(editing.branchId, {
                financialYearId: values.financialYearId
                  ? Number(values.financialYearId)
                  : null,
                dateFormat: values.dateFormat.trim() || null,
                currency: values.currency.trim(),
                timezone: values.timezone.trim() || null,
                defaultCashAccountId: values.defaultCashAccountId
                  ? Number(values.defaultCashAccountId)
                  : null,
                defaultBankAccountId: values.defaultBankAccountId
                  ? Number(values.defaultBankAccountId)
                  : null,
                voucherPrefix: values.voucherPrefix.trim() || null,
                receiptPrefix: values.receiptPrefix.trim() || null,
                invoicePrefix: values.invoicePrefix.trim() || null,
                collectionMode: values.collectionMode.trim() || null,
                collectionAccountId: values.collectionAccountId
                  ? Number(values.collectionAccountId)
                  : null,
                allowBackdatedEntries: values.allowBackdatedEntries,
                backdateLimitDays: values.backdateLimitDays
                  ? Number(values.backdateLimitDays)
                  : null,
                defaultAuctionMode: values.defaultAuctionMode.trim() || null,
                defaultAuctionDay: values.defaultAuctionDay.trim() || null,
                status: values.status,
              });
              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save branch settings.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form className="branch-offcanvas-form">
              <div className="offcanvas-body">
                {status && <div className="alert alert-danger py-2">{status}</div>}

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">General</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Branch</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Building2 size={16} />
                        </span>
                        <input
                          className="form-control"
                          value={
                            editing
                              ? `${editing.branchName || ''}${
                                  editing.branchCode ? ` (${editing.branchCode})` : ''
                                }`
                              : ''
                          }
                          disabled
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Financial Year</label>
                      <Field
                        as="select"
                        name="financialYearId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select financial year</option>
                        {financialYears.map((year) => (
                          <option key={year.financialYearId} value={year.financialYearId}>
                            {year.yearName} ({year.yearCode})
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Currency <span className="req">*</span>
                      </label>
                      <Field
                        name="currency"
                        className="form-control"
                        placeholder="INR"
                        disabled={readOnly}
                      />
                      <div className="text-danger small">
                        <ErrorMessage name="currency" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Date Format</label>
                      <Field
                        as="select"
                        name="dateFormat"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Timezone</label>
                      <Field
                        name="timezone"
                        className="form-control"
                        placeholder="Asia/Kolkata"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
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
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Accounts & Prefixes</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Default Cash Account</label>
                      <Field
                        as="select"
                        name="defaultCashAccountId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select cash account</option>
                        {cashAccounts.map((account) => (
                          <option key={account.accountId} value={account.accountId}>
                            {account.accountName} ({account.accountCode})
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Default Bank Account</label>
                      <Field
                        as="select"
                        name="defaultBankAccountId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select bank account</option>
                        {bankAccounts.map((account) => (
                          <option key={account.accountId} value={account.accountId}>
                            {account.accountName} ({account.accountCode})
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Voucher Prefix</label>
                      <Field name="voucherPrefix" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Receipt Prefix</label>
                      <Field name="receiptPrefix" className="form-control" disabled={readOnly} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Invoice Prefix</label>
                      <Field name="invoicePrefix" className="form-control" disabled={readOnly} />
                    </div>
                  </div>
                </section>

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Collection</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Collection Mode</label>
                      <Field
                        as="select"
                        name="collectionMode"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Bank">Bank</option>
                        <option value="UPI">UPI</option>
                        <option value="Mixed">Mixed</option>
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Collection Account</label>
                      <Field
                        as="select"
                        name="collectionAccountId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select account</option>
                        {collectionAccounts.map((account) => (
                          <option key={account.accountId} value={account.accountId}>
                            {account.accountName} ({account.accountCode})
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-6">
                      <label className="branch-status-card form-check form-switch mb-0">
                        <span className="branch-status-copy">
                          <strong>Allow Backdated Entries</strong>
                          <em>
                            {values.allowBackdatedEntries
                              ? 'Backdating is allowed'
                              : 'Backdating is blocked'}
                          </em>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          className="form-check-input m-0"
                          checked={values.allowBackdatedEntries}
                          disabled={readOnly}
                          onChange={(event) => {
                            void setFieldValue('allowBackdatedEntries', event.target.checked);
                          }}
                        />
                      </label>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Backdate Limit (Days)</label>
                      <Field
                        name="backdateLimitDays"
                        type="number"
                        className="form-control"
                        placeholder="e.g. 7"
                        disabled={readOnly || !values.allowBackdatedEntries}
                      />
                      <div className="text-danger small">
                        <ErrorMessage name="backdateLimitDays" />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mb-0">
                  <h6 className="branch-form-section-title">Auction Defaults</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Default Auction Mode</label>
                      <Field
                        name="defaultAuctionMode"
                        className="form-control"
                        placeholder="e.g. Open / Closed"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Default Auction Day</label>
                      <Field
                        name="defaultAuctionDay"
                        className="form-control"
                        placeholder="e.g. Sunday"
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </section>
              </div>

              <div className="branch-offcanvas-footer border-top">
                <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : 'Save Settings'}
                  </button>
                )}
                {readOnly && editing && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setPanelMode('edit')}
                  >
                    <Pencil size={16} className="me-1" />
                    Edit
                  </button>
                )}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
