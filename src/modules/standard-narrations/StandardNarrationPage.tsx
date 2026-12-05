import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  FileText,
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  NARRATION_TYPES,
  VOUCHER_TYPES,
  allowedPlaceholdersForVouchers,
  emptyStandardNarrationForm,
  standardNarrationApi,
  type StandardNarrationDetail,
  type StandardNarrationFormValues,
  type StandardNarrationRecord,
  type StandardNarrationSummary,
} from '../../services/standardNarrationService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const schema = Yup.object({
  narrationTitle: Yup.string().trim().required('Narration title is required'),
  narrationType: Yup.string().required('Narration type is required'),
  voucherTypes: Yup.array().min(1, 'Select at least one voucher type'),
  narrationTemplate: Yup.string().trim().required('Narration template is required'),
  status: Yup.string().required('Status is required'),
  branchScope: Yup.string().required('Branch scope is required'),
  branchIds: Yup.array().when('branchScope', {
    is: 'Selected Branches',
    then: (s) => s.min(1, 'Select at least one branch'),
    otherwise: (s) => s,
  }),
});

type PanelMode = 'create' | 'edit' | 'view';

const toForm = (detail: StandardNarrationDetail | StandardNarrationRecord): StandardNarrationFormValues => ({
  ...emptyStandardNarrationForm(),
  narrationCode: detail.narrationCode,
  narrationTitle: detail.narrationTitle,
  narrationType: detail.narrationType,
  voucherTypes: detail.voucherTypes,
  narrationTemplate: detail.narrationTemplate,
  description: detail.description ?? '',
  status: detail.status,
  branchScope: detail.branchScope,
  branchIds: detail.branchIds.map(String),
  isDefault: detail.isDefault,
  allowManualEditing: detail.allowManualEditing,
  displayOrder: detail.displayOrder === null ? '' : String(detail.displayOrder),
  effectiveFrom: detail.effectiveFrom ?? '',
  effectiveTo: detail.effectiveTo ?? '',
});

const buildPayload = (values: StandardNarrationFormValues) => ({
  narrationCode: values.narrationCode.trim() || null,
  narrationTitle: values.narrationTitle.trim(),
  narrationType: values.narrationType,
  voucherTypes: values.voucherTypes,
  narrationTemplate: values.narrationTemplate.trim(),
  description: values.description.trim() || null,
  status: values.status,
  branchScope: values.branchScope,
  branchIds: values.branchIds.map(Number),
  isDefault: values.isDefault,
  allowManualEditing: values.allowManualEditing,
  displayOrder: values.displayOrder ? Number(values.displayOrder) : null,
  effectiveFrom: values.effectiveFrom || null,
  effectiveTo: values.effectiveTo || null,
});

const formatDate = (value: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN');
};

export default function StandardNarrationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<StandardNarrationRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [summary, setSummary] = useState<StandardNarrationSummary>({
    totalNarrations: 0,
    activeNarrations: 0,
    inactiveNarrations: 0,
    defaultNarrations: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterVoucher, setFilterVoucher] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterDefault, setFilterDefault] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    type: '',
    voucher: '',
    branchId: '',
    isDefault: '',
    status: '',
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<StandardNarrationDetail | null>(null);
  const pageSize = 50;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await standardNarrationApi.list({
        page,
        pageSize,
        search: query || undefined,
        narrationType: appliedFilters.type || undefined,
        voucherType: appliedFilters.voucher || undefined,
        branchId: appliedFilters.branchId ? Number(appliedFilters.branchId) : undefined,
        isDefault: appliedFilters.isDefault || undefined,
        status: appliedFilters.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSummary(result.summary);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load standard narrations.'
      );
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, query, appliedFilters]);

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 100 });
      setBranches(branchResult.data);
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

  const openEdit = async (record: StandardNarrationRecord) => {
    try {
      const detail = await standardNarrationApi.get(record.narrationId);
      setEditing(detail);
      setPanelMode('edit');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load narration.'
      );
    }
  };

  const openView = async (record: StandardNarrationRecord) => {
    try {
      const detail = await standardNarrationApi.get(record.narrationId);
      setEditing(detail);
      setPanelMode('view');
      setPanelOpen(true);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load narration.'
      );
    }
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: StandardNarrationRecord) => {
    const action = record.status === 'Active' ? 'deactivate' : 'activate';
    if (
      !window.confirm(
        `${action === 'deactivate' ? 'Deactivate' : 'Activate'} narration "${record.narrationTitle}"?`
      )
    ) {
      return;
    }
    try {
      await standardNarrationApi.toggleStatus(record.narrationId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          `Unable to ${action} narration.`
      );
    }
  };

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setAppliedFilters({
      type: filterType,
      voucher: filterVoucher,
      branchId: filterBranchId,
      isDefault: filterDefault,
      status: filterStatus,
    });
  };

  const clearFilters = () => {
    setSearch('');
    setQuery('');
    setFilterType('');
    setFilterVoucher('');
    setFilterBranchId('');
    setFilterDefault('');
    setFilterStatus('');
    setAppliedFilters({
      type: '',
      voucher: '',
      branchId: '',
      isDefault: '',
      status: '',
    });
    setPage(1);
  };

  const initialValues = editing ? toForm(editing) : emptyStandardNarrationForm();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Standard Narration'
      : panelMode === 'edit'
        ? 'Edit Standard Narration'
        : 'Add Standard Narration';

  const summaryCards = useMemo(
    () => [
      { label: 'Total Narrations', value: summary.totalNarrations },
      { label: 'Active Narrations', value: summary.activeNarrations },
      { label: 'Inactive Narrations', value: summary.inactiveNarrations },
      { label: 'Default Narrations', value: summary.defaultNarrations },
    ],
    [summary]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Standard Narrations</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Manage reusable narration templates</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Standard Narration"
            aria-label="Add Standard Narration"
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
                placeholder="Code, title..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Narration Type</label>
            <select
              className="form-select"
              value={filterType}
              onChange={(event) => setFilterType(event.target.value)}
            >
              <option value="">All</option>
              {NARRATION_TYPES.map((item) => (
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
            <label className="form-label small mb-1">Default</label>
            <select
              className="form-select"
              value={filterDefault}
              onChange={(event) => setFilterDefault(event.target.value)}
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
                <th>Title</th>
                <th>Type</th>
                <th>Voucher Type</th>
                <th>Default</th>
                <th>Branch</th>
                <th>Updated At</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    No standard narrations found
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.narrationId}>
                    <td>{record.narrationCode}</td>
                    <td>{record.narrationTitle}</td>
                    <td>{record.narrationType}</td>
                    <td>{record.voucherTypes.join(', ') || '-'}</td>
                    <td>{record.isDefault ? 'Yes' : 'No'}</td>
                    <td>
                      {record.branchScope === 'All Branches'
                        ? 'All'
                        : record.branchNames || `Selected (${record.branchCount})`}
                    </td>
                    <td>{formatDate(record.updatedAt)}</td>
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
              <FileText size={18} />
              {panelTitle}
            </h5>
            <small className="text-muted">
              Sections: Basic Details, Template Configuration, Applicability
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
                  await standardNarrationApi.update(editing.narrationId, payload);
                } else {
                  await standardNarrationApi.create(payload);
                }
                helpers.setSubmitting(false);
                closePanel();
                await loadRecords();
              } catch (err: unknown) {
                helpers.setSubmitting(false);
                helpers.setStatus(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save standard narration.'
                );
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status }) => {
              const readOnly = panelMode === 'view';
              const placeholders = allowedPlaceholdersForVouchers(values.voucherTypes);

              const insertPlaceholder = (key: string) => {
                if (readOnly) return;
                const next = values.narrationTemplate
                  ? `${values.narrationTemplate}${values.narrationTemplate.endsWith(' ') ? '' : ' '}${key}`
                  : key;
                void setFieldValue('narrationTemplate', next);
              };

              return (
                <Form className="branch-form">
                  {status ? <div className="alert alert-danger py-2">{status}</div> : null}

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">A. Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Narration Code <span className="req">*</span>
                        </label>
                        <Field
                          name="narrationCode"
                          className="form-control"
                          disabled={readOnly || panelMode === 'edit'}
                          placeholder="Auto generate if blank"
                        />
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Narration Title <span className="req">*</span>
                        </label>
                        <Field
                          name="narrationTitle"
                          className="form-control"
                          disabled={readOnly}
                        />
                        <ErrorMessage
                          name="narrationTitle"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">
                          Narration Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          name="narrationType"
                          className="form-select"
                          disabled={readOnly}
                        >
                          {NARRATION_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-md-8">
                        <label className="form-label branch-form-label">
                          Voucher Type <span className="req">*</span>
                        </label>
                        <Field
                          as="select"
                          multiple
                          name="voucherTypes"
                          className="form-select"
                          disabled={readOnly}
                          value={values.voucherTypes}
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const selected = Array.from(event.target.selectedOptions).map(
                              (option) => option.value
                            );
                            void setFieldValue('voucherTypes', selected);
                          }}
                        >
                          {VOUCHER_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="voucherTypes"
                          component="div"
                          className="text-danger small"
                        />
                        <small className="text-muted">Hold Ctrl/Cmd to select multiple</small>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">
                          Narration Template <span className="req">*</span>
                        </label>
                        <Field
                          as="textarea"
                          name="narrationTemplate"
                          className="form-control"
                          rows={4}
                          disabled={readOnly}
                          placeholder="Received ₹{amount} from {member_name}..."
                        />
                        <ErrorMessage
                          name="narrationTemplate"
                          component="div"
                          className="text-danger small"
                        />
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
                    <h6 className="branch-form-section-title">B. Template Configuration</h6>
                    <p className="text-muted small mb-2">
                      Insert supported placeholders for the selected voucher types.
                    </p>
                    {values.voucherTypes.length === 0 ? (
                      <div className="alert alert-light border py-2 mb-0">
                        Select voucher types to enable placeholders.
                      </div>
                    ) : (
                      <div className="d-flex flex-wrap gap-2 mb-3">
                        {placeholders.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            disabled={readOnly}
                            title={item.description}
                            onClick={() => insertPlaceholder(item.key)}
                          >
                            {item.key}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Placeholder</th>
                            <th>Description</th>
                          </tr>
                        </thead>
                        <tbody>
                          {placeholders.length === 0 ? (
                            <tr>
                              <td colSpan={2} className="text-muted">
                                No placeholders available
                              </td>
                            </tr>
                          ) : (
                            placeholders.map((item) => (
                              <tr key={item.key}>
                                <td>
                                  <code>{item.key}</code>
                                </td>
                                <td>{item.description}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="branch-form-section">
                    <h6 className="branch-form-section-title">C. Applicability & Settings</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label branch-form-label">Branch Applicable</label>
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
                      <div className="col-md-4">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="isDefault"
                            className="form-check-input"
                            id="isDefault"
                            disabled={readOnly}
                          />
                          <label className="form-check-label" htmlFor="isDefault">
                            Default Narration
                          </label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check form-switch mt-4">
                          <Field
                            type="checkbox"
                            name="allowManualEditing"
                            className="form-check-input"
                            id="allowManualEditing"
                            disabled={readOnly}
                          />
                          <label className="form-check-label" htmlFor="allowManualEditing">
                            Allow Manual Editing
                          </label>
                        </div>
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
                    <div className="alert alert-light border mt-3 mb-0 small">
                      One voucher type can have multiple narrations. Only one default can stay
                      active for the same voucher type and branch scope.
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
