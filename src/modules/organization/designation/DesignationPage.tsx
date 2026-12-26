/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the designation page for the organization designation.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  BriefcaseBusiness,
  Eye,
  FileText,
  Hash,
  Layers3,
  Network,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  departmentApi,
  type DepartmentRecord,
} from '../../../services/departmentService';
import {
  designationApi,
  emptyDesignationForm,
  type DesignationFormValues,
  type DesignationRecord,
} from '../../../services/designationService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../../components/layout/EntryUniqueCode';
import { StatusBadge } from '../../../components/ui';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const designationSchema = Yup.object({
  designationCode: Yup.string().trim().required('Designation code is required').max(30),
  designationName: Yup.string().trim().required('Designation name is required').max(100),
  shortName: Yup.string().trim().max(30).nullable(),
  departmentId: Yup.string().required('Department is required'),
  jobLevel: Yup.string().trim().max(30).nullable(),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

/*
 * This function is used to define the PanelMode type.
*/
type PanelMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the DesignationPage type.
*/
export default function DesignationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<DesignationRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [allDesignations, setAllDesignations] = useState<DesignationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<DesignationRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await designationApi.list({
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
        'Unable to load designations.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async () => {
    try {
      const [departmentResult, designationResult] = await Promise.all([
        departmentApi.list({ page: 1, pageSize: 100, status: 'Active' }),
        designationApi.list({ page: 1, pageSize: 100 }),
      ]);
      setDepartments(departmentResult.data);
      setAllDesignations(designationResult.data);
    } catch {
      setDepartments([]);
      setAllDesignations([]);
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

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: DesignationRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: DesignationRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: DesignationRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate designation "${record.designationName}"?`)) return;
    try {
      await designationApi.deactivate(record.designationId);
      await loadRecords();
      await loadLookups();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to deactivate designation.';
      setError(message);
    }
  };

  const uniqueCode = useEntryUniqueCode(
    panelOpen && panelMode === 'create' ? 'designation' : undefined,
    editing?.designationCode
  );

  const initialValues: DesignationFormValues = editing
    ? {
        designationCode: editing.designationCode ?? '',
        designationName: editing.designationName ?? '',
        shortName: editing.shortName ?? '',
        departmentId: editing.departmentId ? String(editing.departmentId) : '',
        reportingDesignationId: editing.reportingDesignationId
          ? String(editing.reportingDesignationId)
          : '',
        jobLevel: editing.jobLevel ?? '',
        description: editing.description ?? '',
        status: editing.status ?? 'Active',
      }
    : { ...emptyDesignationForm(), designationCode: uniqueCode.code };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view'
      ? 'View Designation'
      : panelMode === 'edit'
        ? 'Edit Designation'
        : 'Add Designation';

  const reportingOptions = useMemo(
    () =>
      allDesignations.filter((item) =>
        editing ? item.designationId !== editing.designationId : true
      ),
    [allDesignations, editing]
  );

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Designation Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage designations, reporting hierarchy, and job levels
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
              placeholder="Search designations..."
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
            title="Add Designation"
            aria-label="Add Designation"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th>Designation Code</th>
                <th>Designation Name</th>
                <th>Short Name</th>
                <th>Department</th>
                <th>Reporting Designation</th>
                <th>Job Level</th>
                <th>Employee Count</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    No designations found. Click Add Designation to create one.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.designationId}>
                      <td className="is-center">{index + 1}</td>
                    <td className="fw-semibold">{record.designationCode}</td>
                    <td>{record.designationName}</td>
                    <td>{record.shortName || '-'}</td>
                    <td>
                      <div>{record.departmentName || '-'}</div>
                      {record.departmentCode && (
                        <div className="small text-muted">{record.departmentCode}</div>
                      )}
                    </td>
                    <td>{record.reportingDesignationName || '-'}</td>
                    <td>{record.jobLevel || '-'}</td>
                    <td>{record.employeeCount}</td>
                    <td>
                      <StatusBadge>{record.status}</StatusBadge>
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
                          onClick={() => {
                            void handleDeactivate(record);
                          }}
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
        <span className="text-muted small">
          Showing {records.length} of {total} designations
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
        aria-labelledby="designationOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <BriefcaseBusiness size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="designationOffcanvasLabel">
                {panelTitle}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {panelMode === 'view'
                  ? 'Review designation details'
                  : 'Enter designation details, department, and reporting line'}
              </p>
            </div>
          </div>
          <EntryUniqueCode
            label="Designation Code"
            value={editing?.designationCode || uniqueCode.code}
          />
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
          validationSchema={designationSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = {
                designationCode: values.designationCode.trim(),
                designationName: values.designationName.trim(),
                shortName: values.shortName.trim() || null,
                departmentId: Number(values.departmentId),
                reportingDesignationId: values.reportingDesignationId
                  ? Number(values.reportingDesignationId)
                  : null,
                jobLevel: values.jobLevel.trim() || null,
                description: values.description.trim() || null,
                status: values.status,
              };

              if (editing) {
                await designationApi.update(editing.designationId, payload);
              } else {
                await designationApi.create(payload);
              }

              closePanel();
              await loadRecords();
              await loadLookups();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save designation.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, isSubmitting, status }) => (
            <Form className="branch-offcanvas-form">
              <div className="offcanvas-body">
                {status && <div className="alert alert-danger py-2">{status}</div>}

                <section className="branch-form-section">
                  <h6 className="branch-form-section-title">Basic Details</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Designation Code <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Hash size={16} />
                        </span>
                        <Field
                          name="designationCode"
                          className="form-control"
                          placeholder="e.g. DES-001"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="designationCode" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Designation Name <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <BriefcaseBusiness size={16} />
                        </span>
                        <Field
                          name="designationName"
                          className="form-control"
                          placeholder="Enter designation name"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="designationName" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Short Name</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <FileText size={16} />
                        </span>
                        <Field
                          name="shortName"
                          className="form-control"
                          placeholder="Optional short name"
                          disabled={readOnly}
                        />
                      </div>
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
                  <h6 className="branch-form-section-title">Hierarchy</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Department <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Network size={16} />
                        </span>
                        <Field
                          as="select"
                          name="departmentId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select department</option>
                          {departments.map((department) => (
                            <option key={department.departmentId} value={department.departmentId}>
                              {department.departmentName} ({department.departmentCode})
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="departmentId" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Reporting Designation</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Layers3 size={16} />
                        </span>
                        <Field
                          as="select"
                          name="reportingDesignationId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">None</option>
                          {reportingOptions.map((item) => (
                            <option key={item.designationId} value={item.designationId}>
                              {item.designationName} ({item.designationCode})
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Job Level</label>
                      <Field
                        name="jobLevel"
                        className="form-control"
                        placeholder="e.g. L1, L2, Senior"
                        disabled={readOnly}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label branch-form-label">Description</label>
                      <Field
                        as="textarea"
                        name="description"
                        className="form-control"
                        rows={4}
                        placeholder="Optional description"
                        disabled={readOnly}
                      />
                    </div>
                  </div>
                </section>

                {panelMode === 'view' && editing && (
                  <section className="branch-form-section mb-0">
                    <h6 className="branch-form-section-title">Summary</h6>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <div className="text-muted small">Employee Count</div>
                        <div className="fw-semibold">{editing.employeeCount}</div>
                      </div>
                      <div className="col-md-6">
                        <div className="text-muted small">Selected Department</div>
                        <div className="fw-semibold">
                          {departments.find(
                            (item) => String(item.departmentId) === values.departmentId
                          )?.departmentName ||
                            editing.departmentName ||
                            '-'}
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>

              <div className="branch-offcanvas-footer border-top">
                <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly && (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting
                      ? 'Saving...'
                      : editing
                        ? 'Update Designation'
                        : 'Create Designation'}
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
