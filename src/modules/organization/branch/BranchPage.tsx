import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Globe2,
  Hash,
  Mail,
  MapPinned,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import * as Yup from 'yup';
import {
  branchApi,
  emptyBranchForm,
  type BranchFormValues,
  type BranchManager,
  type BranchRecord,
} from '../../../services/branchService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const branchSchema = Yup.object({
  branchCode: Yup.string().trim().required('Branch code is required'),
  branchName: Yup.string().trim().required('Branch name is required'),
  branchMailId: Yup.string().email('Enter a valid email').nullable(),
  branchPincode: Yup.string()
    .matches(/^\d{6}$/, 'Enter a valid 6-digit pincode')
    .nullable(),
});

export default function BranchPage() {
  const [records, setRecords] = useState<BranchRecord[]>([]);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<BranchRecord | null>(null);
  const [pincodeStatus, setPincodeStatus] = useState<string | null>(null);
  const pageSize = 10;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await branchApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load branches.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadManagers = useCallback(async () => {
    try {
      const result = await branchApi.managers();
      setManagers(result.data);
    } catch {
      setManagers([]);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void loadManagers();
  }, [loadManagers]);

  const openCreate = () => {
    setEditing(null);
    setPincodeStatus(null);
    setPanelOpen(true);
  };

  const openEdit = (record: BranchRecord) => {
    setEditing(record);
    setPincodeStatus(null);
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPincodeStatus(null);
  };

  const handleDelete = async (record: BranchRecord) => {
    if (!window.confirm(`Delete branch "${record.branchName}"?`)) return;
    try {
      await branchApi.remove(record.branchID);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to delete branch.';
      setError(message);
    }
  };

  const initialValues: BranchFormValues = editing
    ? {
        branchCode: editing.branchCode ?? '',
        branchName: editing.branchName ?? '',
        branchPhoneNumber: editing.branchPhoneNumber ?? '',
        branchMailId: editing.branchMailId ?? '',
        branchAddressLine1: editing.branchAddressLine1 ?? '',
        branchAddressLine2: editing.branchAddressLine2 ?? '',
        branchPincode: editing.branchPincode ?? '',
        branchCity: editing.branchCity ?? '',
        branchState: editing.branchState ?? '',
        branchCountry: editing.branchCountry ?? 'India',
        branchManagerID: editing.branchManagerID ? String(editing.branchManagerID) : '',
        isActive: Boolean(editing.isActive),
        isPublish: Boolean(editing.isPublish),
      }
    : emptyBranchForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Branch</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage branch details, address auto-fill, and branch managers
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
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={openCreate}
            title="Add Branch"
            aria-label="Add Branch"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="emp-row-list">
        {loading ? (
          <div className="emp-row-empty">Loading branches...</div>
        ) : records.length === 0 ? (
          <div className="emp-row-empty">No branches found. Click Add Branch to create one.</div>
        ) : (
          records.map((record) => (
            <article key={record.branchID} className="emp-row">
              <div className="emp-row-main">
                <div className="emp-row-avatar" aria-hidden="true">
                  <Building2 size={18} />
                </div>
                <div className="emp-row-identity">
                  <div className="emp-row-name">{record.branchName}</div>
                  <div className="emp-row-code">{record.branchCode}</div>
                  <div className="branch-status-badges">
                    <span className={`badge ${record.isActive ? 'text-bg-success' : 'text-bg-secondary'}`}>
                      {record.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <span className={`badge ${record.isPublish ? 'text-bg-primary' : 'text-bg-light text-dark border'}`}>
                      {record.isPublish ? 'Published' : 'Unpublished'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="emp-row-meta">
                <div className="emp-row-meta-item">
                  <Phone size={14} />
                  <span>{record.branchPhoneNumber || '-'}</span>
                </div>
                <div className="emp-row-meta-item">
                  <Mail size={14} />
                  <span>{record.branchMailId || '-'}</span>
                </div>
                <div className="emp-row-meta-item">
                  <MapPin size={14} />
                  <span>
                    {[record.branchCity, record.branchState, record.branchPincode]
                      .filter(Boolean)
                      .join(', ') || '-'}
                  </span>
                </div>
                <div className="emp-row-meta-item">
                  <UserRound size={14} />
                  <span>{record.managerName || 'No manager assigned'}</span>
                </div>
              </div>

              <div className="emp-row-side">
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
                  title="Delete"
                  onClick={() => {
                    void handleDelete(record);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))
        )}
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

      {panelOpen && (
        <div className="offcanvas-backdrop fade show" onClick={closePanel} />
      )}

      <div
        className={`offcanvas offcanvas-end branch-offcanvas${panelOpen ? ' show' : ''}`}
        tabIndex={-1}
        aria-labelledby="branchOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <Building2 size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="branchOffcanvasLabel">
                {editing ? 'Edit Branch' : 'Add Branch'}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {editing
                  ? 'Update branch details and manager assignment'
                  : 'Enter branch details, address, and assign a manager'}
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
          validationSchema={branchSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            try {
              const payload = {
                ...values,
                branchManagerID: values.branchManagerID
                  ? Number(values.branchManagerID)
                  : null,
              };

              if (editing) {
                await branchApi.update(editing.branchID, payload);
              } else {
                await branchApi.create(payload);
              }

              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save branch.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => {
            const lookupPincode = async (pincode: string) => {
              if (!/^\d{6}$/.test(pincode)) {
                setPincodeStatus(null);
                return;
              }
              setPincodeStatus('Looking up pincode...');
              try {
                const result = await branchApi.lookupPincode(pincode);
                await setFieldValue('branchCity', result.city || '');
                await setFieldValue('branchState', result.state || '');
                await setFieldValue('branchCountry', result.country || 'India');
                setPincodeStatus(
                  `Filled from pincode: ${result.city}, ${result.state}, ${result.country}`
                );
              } catch (err: unknown) {
                const message =
                  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                  'Pincode lookup failed.';
                setPincodeStatus(message);
              }
            };

            return (
              <Form className="branch-offcanvas-form">
                <div className="offcanvas-body">
                  {status && <div className="alert alert-danger py-2">{status}</div>}

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">Basic Details</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Branch Code <span className="req">*</span>
                        </label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Hash size={16} />
                          </span>
                          <Field
                            name="branchCode"
                            className="form-control"
                            placeholder="e.g. BR-001"
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="branchCode" />
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">
                          Branch Name <span className="req">*</span>
                        </label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Building2 size={16} />
                          </span>
                          <Field
                            name="branchName"
                            className="form-control"
                            placeholder="Enter branch name"
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="branchName" />
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">Status</h6>
                    <div className="branch-status-toggles">
                      <label className="branch-status-card form-check form-switch">
                        <span className="branch-status-copy">
                          <strong>Is Active</strong>
                          <em>{values.isActive ? 'Branch is active' : 'Branch is inactive'}</em>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          className="form-check-input m-0"
                          checked={values.isActive}
                          onChange={(event) => {
                            void setFieldValue('isActive', event.target.checked);
                          }}
                        />
                      </label>
                      <label className="branch-status-card form-check form-switch">
                        <span className="branch-status-copy">
                          <strong>Is Publish</strong>
                          <em>
                            {values.isPublish ? 'Visible / published' : 'Hidden / unpublished'}
                          </em>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          className="form-check-input m-0"
                          checked={values.isPublish}
                          onChange={(event) => {
                            void setFieldValue('isPublish', event.target.checked);
                          }}
                        />
                      </label>
                    </div>
                  </section>

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">Contact</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Phone Number</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Phone size={16} />
                          </span>
                          <Field
                            name="branchPhoneNumber"
                            className="form-control"
                            placeholder="Enter phone number"
                          />
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">Email Address</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Mail size={16} />
                          </span>
                          <Field
                            name="branchMailId"
                            type="email"
                            className="form-control"
                            placeholder="branch@example.com"
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="branchMailId" />
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="branch-form-section">
                    <h6 className="branch-form-section-title">Address</h6>
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label branch-form-label">Address Line 1</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <MapPin size={16} />
                          </span>
                          <Field
                            name="branchAddressLine1"
                            className="form-control"
                            placeholder="Street, area, landmark"
                          />
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Address Line 2</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <MapPinned size={16} />
                          </span>
                          <Field
                            name="branchAddressLine2"
                            className="form-control"
                            placeholder="Optional address line"
                          />
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Pincode</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Hash size={16} />
                          </span>
                          <Field
                            name="branchPincode"
                            className="form-control"
                            maxLength={6}
                            placeholder="6-digit pincode"
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const value = event.target.value.replace(/\D/g, '').slice(0, 6);
                              await setFieldValue('branchPincode', value);
                              if (value.length === 6) {
                                await lookupPincode(value);
                              } else {
                                setPincodeStatus(null);
                              }
                            }}
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="branchPincode" />
                        </div>
                        {pincodeStatus && (
                          <div className="form-text text-primary">{pincodeStatus}</div>
                        )}
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">City</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <MapPin size={16} />
                          </span>
                          <Field
                            name="branchCity"
                            className="form-control"
                            placeholder="City"
                          />
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label branch-form-label">State</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <MapPinned size={16} />
                          </span>
                          <Field
                            name="branchState"
                            className="form-control"
                            placeholder="State"
                          />
                        </div>
                      </div>
                      <div className="col-12">
                        <label className="form-label branch-form-label">Country</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <Globe2 size={16} />
                          </span>
                          <Field
                            name="branchCountry"
                            className="form-control"
                            placeholder="Country"
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="branch-form-section mb-0">
                    <h6 className="branch-form-section-title">Manager</h6>
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label branch-form-label">Branch Manager</label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <UserRound size={16} />
                          </span>
                          <Field as="select" name="branchManagerID" className="form-select">
                            <option value="">Select staff member</option>
                            {managers.map((manager) => (
                              <option key={manager.userID} value={manager.userID}>
                                {manager.fullName}
                                {manager.employeeCode ? ` (${manager.employeeCode})` : ''}
                                {manager.designation ? ` - ${manager.designation}` : ''}
                              </option>
                            ))}
                          </Field>
                        </div>
                        {managers.length === 0 && (
                          <div className="form-text">
                            No staff found. Add employees first to assign a manager.
                          </div>
                        )}
                        {values.branchManagerID && (
                          <div className="form-text">
                            Selected:{' '}
                            {managers.find((m) => String(m.userID) === values.branchManagerID)
                              ?.fullName || 'Staff member'}
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>

                <div className="branch-offcanvas-footer border-top">
                  <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : editing ? 'Update Branch' : 'Create Branch'}
                  </button>
                </div>
              </Form>
            );
          }}
        </Formik>
      </div>
    </div>
  );
}
