import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Eye, Pencil, Plus, Power, Save, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import * as Yup from 'yup';
import {
  emptyFooterConfigurationForm,
  footerConfigurationApi,
  type FooterConfigurationFormValues,
  type FooterConfigurationRecord,
} from '../../../services/footerConfigurationService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const schema = Yup.object({
  configurationName: Yup.string().trim().required('Configuration name is required').max(150),
  documentTypes: Yup.array().of(Yup.string()).min(1, 'Select at least one document type'),
  emailAddress: Yup.string().trim().email('Enter a valid email').nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required(),
});

type PanelMode = 'create' | 'edit' | 'view';

export default function FooterConfigurationPage() {
  const [records, setRecords] = useState<FooterConfigurationRecord[]>([]);
  const [documentTypeOptions, setDocumentTypeOptions] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<FooterConfigurationRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await footerConfigurationApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load footer configurations.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void footerConfigurationApi
      .lookups()
      .then((result) => setDocumentTypeOptions(result.documentTypes))
      .catch(() => setDocumentTypeOptions([]));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: FooterConfigurationRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: FooterConfigurationRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: FooterConfigurationRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate "${record.configurationName}"?`)) return;
    try {
      await footerConfigurationApi.deactivate(record.footerConfigId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate configuration.'
      );
    }
  };

  const onSignatureChange = (
    event: ChangeEvent<HTMLInputElement>,
    setFieldValue: (field: string, value: string) => void
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Signature image must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFieldValue('signatureImage', String(reader.result ?? ''));
    reader.readAsDataURL(file);
  };

  const initialValues: FooterConfigurationFormValues = editing
    ? {
        configurationName: editing.configurationName,
        documentTypes: editing.documentTypes ?? [],
        companyName: editing.companyName ?? '',
        companyAddress: editing.companyAddress ?? '',
        phoneNumber: editing.phoneNumber ?? '',
        emailAddress: editing.emailAddress ?? '',
        website: editing.website ?? '',
        footerText: editing.footerText ?? '',
        termsAndConditions: editing.termsAndConditions ?? '',
        authorizedPersonName: editing.authorizedPersonName ?? '',
        designation: editing.designation ?? '',
        signatureImage: editing.signatureImage ?? '',
        status: editing.status,
      }
    : emptyFooterConfigurationForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Footer Configuration'
      : panelMode === 'edit'
        ? 'Edit Footer Configuration'
        : 'Add Footer Configuration';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Footer Configuration</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Configure print footers for receipts, vouchers and reports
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
              placeholder="Search configurations..."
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
            title="Add Configuration"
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
                <th>Configuration Name</th>
                <th>Document Types</th>
                <th>Company</th>
                <th>Authorized Person</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No footer configurations found.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.footerConfigId}>
                    <td className="fw-semibold">{record.configurationName}</td>
                    <td>{record.documentTypes.join(', ') || '-'}</td>
                    <td>{record.companyName || '-'}</td>
                    <td>
                      {record.authorizedPersonName || '-'}
                      {record.designation ? (
                        <div className="small text-muted">{record.designation}</div>
                      ) : null}
                    </td>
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
                configurationName: values.configurationName.trim(),
                documentTypes: values.documentTypes,
                companyName: values.companyName.trim() || null,
                companyAddress: values.companyAddress.trim() || null,
                phoneNumber: values.phoneNumber.trim() || null,
                emailAddress: values.emailAddress.trim() || null,
                website: values.website.trim() || null,
                footerText: values.footerText.trim() || null,
                termsAndConditions: values.termsAndConditions.trim() || null,
                authorizedPersonName: values.authorizedPersonName.trim() || null,
                designation: values.designation.trim() || null,
                signatureImage: values.signatureImage || null,
                status: values.status,
              };
              try {
                if (editing) {
                  await footerConfigurationApi.update(editing.footerConfigId, payload);
                } else {
                  await footerConfigurationApi.create(payload);
                }
                closePanel();
                await loadRecords();
              } catch (err: unknown) {
                setError(
                  ((err as { response?: { data?: { message?: string } } })?.response?.data
                    ?.message) ?? 'Unable to save footer configuration.'
                );
              } finally {
                helpers.setSubmitting(false);
              }
            }}
          >
            {({ values, isSubmitting, setFieldValue }) => (
              <Form>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Configuration Name <span className="req">*</span>
                    </label>
                    <Field name="configurationName" className="form-control" disabled={readOnly} />
                    <ErrorMessage
                      name="configurationName"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">
                      Document Type <span className="req">*</span>
                    </label>
                    <Field
                      as="select"
                      multiple
                      name="documentTypes"
                      className="form-select"
                      disabled={readOnly}
                      value={values.documentTypes}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        const selected = Array.from(event.target.selectedOptions).map(
                          (option) => option.value
                        );
                        void setFieldValue('documentTypes', selected);
                      }}
                      style={{ minHeight: 120 }}
                    >
                      {documentTypeOptions.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Field>
                    <div className="form-text">Hold Ctrl/Cmd to select multiple.</div>
                    <ErrorMessage
                      name="documentTypes"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Company Name</label>
                    <Field name="companyName" className="form-control" disabled={readOnly} />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Company Address</label>
                    <Field
                      as="textarea"
                      name="companyAddress"
                      className="form-control"
                      rows={2}
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Phone Number</label>
                    <Field name="phoneNumber" className="form-control" disabled={readOnly} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Email Address</label>
                    <Field name="emailAddress" type="email" className="form-control" disabled={readOnly} />
                    <ErrorMessage
                      name="emailAddress"
                      component="div"
                      className="text-danger small"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Website</label>
                    <Field name="website" className="form-control" disabled={readOnly} />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Footer Text</label>
                    <Field
                      as="textarea"
                      name="footerText"
                      className="form-control"
                      rows={2}
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Terms & Conditions</label>
                    <Field
                      as="textarea"
                      name="termsAndConditions"
                      className="form-control"
                      rows={3}
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Authorized Person Name</label>
                    <Field
                      name="authorizedPersonName"
                      className="form-control"
                      disabled={readOnly}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label branch-form-label">Designation</label>
                    <Field name="designation" className="form-control" disabled={readOnly} />
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Signature Image</label>
                    {!readOnly ? (
                      <input
                        type="file"
                        accept="image/*"
                        className="form-control"
                        onChange={(event) => onSignatureChange(event, setFieldValue)}
                      />
                    ) : null}
                    {values.signatureImage ? (
                      <div className="mt-2">
                        <img
                          src={values.signatureImage}
                          alt="Signature preview"
                          style={{ maxHeight: 64, maxWidth: 180, objectFit: 'contain' }}
                        />
                        {!readOnly ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-link text-danger"
                            onClick={() => void setFieldValue('signatureImage', '')}
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="col-12">
                    <label className="form-label branch-form-label">Status</label>
                    <Field as="select" name="status" className="form-select" disabled={readOnly}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </Field>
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
