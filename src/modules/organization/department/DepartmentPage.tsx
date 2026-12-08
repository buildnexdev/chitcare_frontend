import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Building2,
  Eye,
  FileText,
  Hash,
  Network,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { branchApi, type BranchManager, type BranchRecord } from '../../../services/branchService';
import {
  departmentApi,
  emptyDepartmentForm,
  type DepartmentFormValues,
  type DepartmentRecord,
} from '../../../services/departmentService';
import '../../../styles/employee-form.css';
import '../../../styles/employee-list.css';

const departmentSchema = Yup.object({
  departmentCode: Yup.string().trim().required('Department code is required').max(30),
  departmentName: Yup.string().trim().required('Department name is required').max(100),
  shortName: Yup.string().trim().max(30).nullable(),
  branchId: Yup.string().required('Branch is required'),
  status: Yup.string().oneOf(['Active', 'Inactive']).required('Status is required'),
});

type PanelMode = 'create' | 'edit' | 'view';

export default function DepartmentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [records, setRecords] = useState<DepartmentRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<PanelMode>('create');
  const [editing, setEditing] = useState<DepartmentRecord | null>(null);
  const pageSize = 10;
  const readOnly = panelMode === 'view';

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await departmentApi.list({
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
        'Unable to load departments.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, managerResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 100 }),
        branchApi.managers(),
      ]);
      setBranches(branchResult.data);
      setManagers(managerResult.data);
    } catch {
      setBranches([]);
      setManagers([]);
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

  const openEdit = (record: DepartmentRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: DepartmentRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleDeactivate = async (record: DepartmentRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate department "${record.departmentName}"?`)) return;
    try {
      await departmentApi.deactivate(record.departmentId);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
          ?.message ??
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to deactivate department.';
      setError(message);
    }
  };

  const initialValues: DepartmentFormValues = editing
    ? {
        departmentCode: editing.departmentCode ?? '',
        departmentName: editing.departmentName ?? '',
        shortName: editing.shortName ?? '',
        branchId: editing.branchId ? String(editing.branchId) : '',
        departmentHeadId: editing.departmentHeadId ? String(editing.departmentHeadId) : '',
        description: editing.description ?? '',
        status: editing.status ?? 'Active',
      }
    : emptyDepartmentForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const panelTitle =
    panelMode === 'view' ? 'View Department' : panelMode === 'edit' ? 'Edit Department' : 'Add Department';

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Department Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage departments by branch, head, and status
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
              placeholder="Search departments..."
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
            title="Add Department"
            aria-label="Add Department"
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
                <th>Department Code</th>
                <th>Department Name</th>
                <th>Short Name</th>
                <th>Branch</th>
                <th>Department Head</th>
                <th>Employee Count</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No departments found. Click Add Department to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.departmentId}>
                    <td className="fw-semibold">{record.departmentCode}</td>
                    <td>{record.departmentName}</td>
                    <td>{record.shortName || '-'}</td>
                    <td>
                      <div>{record.branchName || '-'}</div>
                      {record.branchCode && (
                        <div className="small text-muted">{record.branchCode}</div>
                      )}
                    </td>
                    <td>{record.departmentHeadName || '-'}</td>
                    <td>{record.employeeCount}</td>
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
          Showing {records.length} of {total} departments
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
        aria-labelledby="departmentOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <Network size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="departmentOffcanvasLabel">
                {panelTitle}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {panelMode === 'view'
                  ? 'Review department details'
                  : 'Enter department details, branch, and head'}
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
          validationSchema={departmentSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            try {
              const payload = {
                departmentCode: values.departmentCode.trim(),
                departmentName: values.departmentName.trim(),
                shortName: values.shortName.trim() || null,
                branchId: Number(values.branchId),
                departmentHeadId: values.departmentHeadId
                  ? Number(values.departmentHeadId)
                  : null,
                description: values.description.trim() || null,
                status: values.status,
              };

              if (editing) {
                await departmentApi.update(editing.departmentId, payload);
              } else {
                await departmentApi.create(payload);
              }

              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response
                  ?.data?.message ??
                  (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save department.';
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
                        Department Code <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Hash size={16} />
                        </span>
                        <Field
                          name="departmentCode"
                          className="form-control"
                          placeholder="e.g. DEP-001"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="departmentCode" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Department Name <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Network size={16} />
                        </span>
                        <Field
                          name="departmentName"
                          className="form-control"
                          placeholder="Enter department name"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="departmentName" />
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
                  <h6 className="branch-form-section-title">Assignment</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">
                        Branch <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Building2 size={16} />
                        </span>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={branch.branchID}>
                              {branch.branchName} ({branch.branchCode})
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="branchId" />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Department Head</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <UserRound size={16} />
                        </span>
                        <Field
                          as="select"
                          name="departmentHeadId"
                          className="form-select"
                          disabled={readOnly}
                        >
                          <option value="">Select staff member</option>
                          {managers.map((manager) => (
                            <option key={manager.userID} value={manager.userID}>
                              {manager.fullName}
                              {manager.employeeCode ? ` (${manager.employeeCode})` : ''}
                            </option>
                          ))}
                        </Field>
                      </div>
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
                        <div className="text-muted small">Selected Branch</div>
                        <div className="fw-semibold">
                          {branches.find((item) => String(item.branchID) === values.branchId)
                            ?.branchName ||
                            editing.branchName ||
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
                        ? 'Update Department'
                        : 'Create Department'}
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
