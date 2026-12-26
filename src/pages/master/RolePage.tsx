/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role page for the pages master.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Hash,
  LayoutGrid,
  Pencil,
  Plus,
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
} from '../../lib/roleApi';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

const roleSchema = Yup.object({
  roleCode: Yup.string().trim().required('Role code is required'),
  roleName: Yup.string().trim().required('Role name is required'),
});

/*
 * This function is used to define the RoleViewMode type.
*/
type RoleViewMode = 'table' | 'grid';
const ROLE_VIEW_KEY = 'chitcare-role-view';

/*
 * This function is used to define the RolePage type.
*/
export default function RolePage() {
  const [records, setRecords] = useState<RoleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<RoleRecord | null>(null);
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
    setPanelOpen(true);
  };

  const openEdit = (record: RoleRecord) => {
    setEditing(record);
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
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
      }
    : emptyRoleForm();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Role</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Manage role codes and names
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
        <div className="emp-row-empty"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      ) : records.length === 0 ? (
        <div className="emp-row-empty">No roles found. Click + to create one.</div>
      ) : viewMode === 'table' ? (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th scope="col">Role</th>
                <th scope="col">Role Code</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={record.roleID}>
                      <td className="is-center">{index + 1}</td>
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
                  <td className="text-end">
                    <div className="role-table-actions">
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
                {editing ? 'Edit Role' : 'Add Role'}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                {editing ? 'Update role code and name' : 'Create a role with code and name'}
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
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="roleName" />
                      </div>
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
                  {isSubmitting ? 'Saving...' : editing ? 'Update Role' : 'Create Role'}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}
