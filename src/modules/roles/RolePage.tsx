import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  Hash,
  LayoutGrid,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Shield,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import * as Yup from 'yup';
import {
  emptyRoleForm,
  roleApi,
  type RoleFormValues,
  type RoleRecord,
} from '../../services/roleService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const roleSchema = Yup.object({
  roleCode: Yup.string().trim().required('Role code is required'),
  roleName: Yup.string().trim().required('Role name is required'),
});

type RoleViewMode = 'table' | 'grid';
const ROLE_VIEW_KEY = 'chitcare-role-view';

export default function RolePage() {
  const [records, setRecords] = useState<RoleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<'create' | 'edit' | 'view'>('create');
  const [editing, setEditing] = useState<RoleRecord | null>(null);
  const readOnly = panelMode === 'view';
  const [viewMode, setViewMode] = useState<RoleViewMode>(() => {
    const saved = localStorage.getItem(ROLE_VIEW_KEY);
    return saved === 'grid' || saved === 'table' ? saved : 'table';
  });
  const pageSize = 10;

  useEffect(() => {
    localStorage.setItem(ROLE_VIEW_KEY, viewMode);
  }, [viewMode]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await roleApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to load roles.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: RoleRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: RoleRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleActive = async (record: RoleRecord) => {
    try {
      if (record.isActive) await roleApi.deactivate(record.roleID);
      else await roleApi.activate(record.roleID);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to update role status.'
      );
    }
  };

  const handleDelete = async (record: RoleRecord) => {
    if (!window.confirm(`Delete role "${record.roleName}"?`)) return;
    try {
      await roleApi.remove(record.roleID);
      await loadRecords();
    } catch (err: unknown) {
      const message =
        ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
        'Unable to delete role.';
      setError(message);
    }
  };

  const initialValues: RoleFormValues = editing
    ? {
        roleCode: editing.roleCode ?? '',
        roleName: editing.roleName ?? '',
        description: editing.description ?? '',
        isActive: Boolean(editing.isActive),
      }
    : emptyRoleForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Role Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Create and manage application user roles
          </p>
        </div>

        <div className="page-header-actions">
          <div className="btn-group role-view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`btn btn-outline-secondary${viewMode === 'table' ? ' active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table view"
              aria-label="Table view"
              aria-pressed={viewMode === 'table'}
            >
              <Table2 size={16} />
            </button>
            <button
              type="button"
              className={`btn btn-outline-secondary${viewMode === 'grid' ? ' active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search roles..."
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
            title="Add Role"
            aria-label="Add Role"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {loading ? (
        <div className="emp-row-empty">Loading roles...</div>
      ) : records.length === 0 ? (
        <div className="emp-row-empty">No roles found. Click + to create one.</div>
      ) : viewMode === 'table' ? (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Role Code</th>
                <th scope="col">Description</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.roleID}>
                  <td>
                    <div className="role-table-name-cell">
                      <div className="emp-row-avatar role-table-avatar" aria-hidden="true">
                        <Shield size={16} />
                      </div>
                      <span className="fw-semibold">{record.roleName}</span>
                    </div>
                  </td>
                  <td>
                    <span className="role-code-pill">{record.roleCode}</span>
                  </td>
                  <td>{record.description || '-'}</td>
                  <td>
                    <span
                      className={`badge ${record.isActive ? 'text-bg-success' : 'text-bg-secondary'}`}
                    >
                      {record.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="text-end">
                    <div className="role-table-actions">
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
                        className="btn btn-sm btn-outline-warning"
                        title={record.isActive ? 'Deactivate' : 'Activate'}
                        onClick={() => void handleToggleActive(record)}
                      >
                        <Power size={14} />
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="role-grid">
          {records.map((record) => (
            <article key={record.roleID} className="role-grid-card">
              <div className="role-grid-card-top">
                <div className="emp-row-avatar" aria-hidden="true">
                  <Shield size={18} />
                </div>
                <div className="role-grid-card-actions">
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
              </div>
              <div className="role-grid-card-body">
                <h3 className="role-grid-card-name">{record.roleName}</h3>
                <span className="role-code-pill">{record.roleCode}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} roles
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
        aria-labelledby="roleOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <Shield size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="roleOffcanvasLabel">
                {panelMode === 'view' ? 'View Role' : editing ? 'Edit Role' : 'Add Role'}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                Examples: Super Admin, Admin, Branch Manager, Accountant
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
          validationSchema={roleSchema}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            try {
              const payload = {
                roleCode: values.roleCode.trim(),
                roleName: values.roleName.trim(),
                description: values.description.trim() || null,
                isActive: values.isActive,
              };

              if (editing) {
                await roleApi.update(editing.roleID, payload);
              } else {
                await roleApi.create(payload);
              }

              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              const message =
                ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message ?? (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
                'Unable to save role.';
              helpers.setStatus(message);
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status }) => (
            <Form className="branch-offcanvas-form">
              <div className="offcanvas-body">
                {status && <div className="alert alert-danger py-2">{status}</div>}

                <section className="branch-form-section mb-0">
                  <h6 className="branch-form-section-title">Role Details</h6>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label branch-form-label">
                        Role Code <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Hash size={16} />
                        </span>
                        <Field
                          name="roleCode"
                          className="form-control"
                          placeholder="e.g. ROLE-001"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="roleCode" />
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label branch-form-label">
                        Role Name <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Shield size={16} />
                        </span>
                        <Field
                          name="roleName"
                          className="form-control"
                          placeholder="Enter role name"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="roleName" />
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label branch-form-label">Description</label>
                      <Field
                        as="textarea"
                        name="description"
                        className="form-control"
                        rows={3}
                        disabled={readOnly}
                      />
                    </div>

                    <div className="col-12">
                      <div className="form-check">
                        <Field
                          type="checkbox"
                          name="isActive"
                          className="form-check-input"
                          id="roleIsActive"
                          disabled={readOnly}
                        />
                        <label className="form-check-label" htmlFor="roleIsActive">
                          Active
                        </label>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="branch-offcanvas-footer border-top">
                <button type="button" className="btn btn-outline-secondary" onClick={closePanel}>
                  {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly ? (
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting ? 'Saving...' : editing ? 'Update Role' : 'Create Role'}
                  </button>
                ) : null}
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
