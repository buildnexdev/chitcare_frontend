/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the user management page for the user access.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  Eye,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  Plus,
  Power,
  Save,
  Search,
  User,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import * as Yup from 'yup';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accessUserApi,
  emptyAccessUserForm,
  type AccessUserFormValues,
  type AccessUserRecord,
} from '../../services/accessUserService';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { StatusBadge } from '../../components/ui';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

/*
 * This function is used to define the userSchema type.
*/
const userSchema = (isCreate: boolean) =>
  Yup.object({
    employeeName: Yup.string().trim().required('Employee name is required'),
    username: Yup.string().trim().required('Username is required'),
    email: Yup.string().trim().email('Enter a valid email').nullable(),
    mobileNumber: Yup.string().trim().nullable(),
    password: isCreate
      ? Yup.string().trim().min(6, 'Min 6 characters').required('Password is required')
      : Yup.string().trim().nullable(),
    employeeId: Yup.string().trim().nullable(),
    department: Yup.string().trim().nullable(),
    designation: Yup.string().trim().nullable(),
    defaultBranchId: Yup.string().nullable(),
    status: Yup.mixed<'Active' | 'Inactive'>().oneOf(['Active', 'Inactive']).required(),
  });

/*
 * This function is used to define the LookupState type.
*/
type LookupState = {
  branches: Array<{ branchId: number; branchCode: string; branchName: string }>;
  departments: Array<{ departmentId: number; departmentName: string }>;
  designations: Array<{ designationId: number; designationName: string }>;
};

/*
 * This function is used to define the UserManagementPage type.
*/
export default function UserManagementPage() {
  const [records, setRecords] = useState<AccessUserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<'create' | 'edit' | 'view'>('create');
  const [editing, setEditing] = useState<AccessUserRecord | null>(null);
  const [lookups, setLookups] = useState<LookupState>({
    branches: [],
    departments: [],
    designations: [],
  });
  const readOnly = panelMode === 'view';
  const pageSize = 10;

  const loadLookups = useCallback(async () => {
    try {
      const result = await accessUserApi.lookups();
      setLookups(result);
    } catch {
      setLookups({ branches: [], departments: [], designations: [] });
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await accessUserApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const openCreate = () => {
    setEditing(null);
    setPanelMode('create');
    setPanelOpen(true);
  };

  const openEdit = (record: AccessUserRecord) => {
    setEditing(record);
    setPanelMode('edit');
    setPanelOpen(true);
  };

  const openView = (record: AccessUserRecord) => {
    setEditing(record);
    setPanelMode('view');
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
    setPanelMode('create');
  };

  const handleToggleStatus = async (record: AccessUserRecord) => {
    try {
      if (record.status === 'Active') await accessUserApi.deactivate(record.userId);
      else await accessUserApi.activate(record.userId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to update user status.'));
    }
  };

  const handleResetPassword = async (record: AccessUserRecord) => {
    const password = window.prompt(
      `Reset password for "${record.username}". Leave blank for default (Welcome@123).`,
      ''
    );
    if (password === null) return;
    try {
      await accessUserApi.resetPassword(record.userId, password.trim() || undefined);
      window.alert('Password reset successfully.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to reset password.'));
    }
  };

  const uniqueCode = useEntryUniqueCode(
    panelOpen && panelMode === 'create' ? 'staff' : undefined,
    editing?.employeeId
  );

  const initialValues: AccessUserFormValues = editing
    ? {
        employeeName: editing.employeeName ?? '',
        username: editing.username ?? '',
        email: editing.email ?? '',
        mobileNumber: editing.mobileNumber ?? '',
        password: '',
        employeeId: editing.employeeId ?? '',
        department: editing.department ?? '',
        designation: editing.designation ?? '',
        defaultBranchId: editing.defaultBranchId ? String(editing.defaultBranchId) : '',
        status: editing.status,
      }
    : { ...emptyAccessUserForm(), employeeId: uniqueCode.code };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">User Management</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Create and manage application users</p>
        </div>

        <div className="page-header-actions">
          <div className="input-group page-header-search">
            <span className="input-group-text bg-white">
              <Search size={16} />
            </span>
            <input
              type="search"
              className="form-control"
              placeholder="Search users..."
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
            title="Add User"
            aria-label="Add User"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {loading ? (
        <div className="emp-row-empty"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      ) : records.length === 0 ? (
        <div className="emp-row-empty">No users found. Click + to create one.</div>
      ) : (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th scope="col">Employee</th>
                <th scope="col">Username</th>
                <th scope="col">Email</th>
                <th scope="col">Mobile</th>
                <th scope="col">Branch</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-end">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={record.userId}>
                      <td className="is-center">{index + 1}</td>
                  <td>
                    <div className="role-table-name-cell">
                      <div className="emp-row-avatar role-table-avatar" aria-hidden="true">
                        <UserRound size={16} />
                      </div>
                      <div>
                        <div className="fw-semibold">{record.employeeName || '-'}</div>
                        <div className="text-muted small">{record.employeeId || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td>{record.username}</td>
                  <td>{record.email || '-'}</td>
                  <td>{record.mobileNumber || '-'}</td>
                  <td>{record.defaultBranchName || '-'}</td>
                  <td>
                    <StatusBadge>{record.status}</StatusBadge>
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
                        className="btn btn-sm btn-outline-info"
                        title="Reset Password"
                        onClick={() => void handleResetPassword(record)}
                      >
                        <KeyRound size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-warning"
                        title={record.status === 'Active' ? 'Deactivate' : 'Activate'}
                        onClick={() => void handleToggleStatus(record)}
                      >
                        <Power size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} users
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
        aria-labelledby="userOffcanvasLabel"
        style={{ visibility: panelOpen ? 'visible' : 'hidden' }}
      >
        <div className="offcanvas-header branch-offcanvas-header">
          <div className="branch-offcanvas-heading">
            <div className="branch-offcanvas-icon" aria-hidden="true">
              <UserRound size={20} />
            </div>
            <div>
              <h5 className="offcanvas-title mb-0" id="userOffcanvasLabel">
                {panelMode === 'view' ? 'View User' : editing ? 'Edit User' : 'Add User'}
              </h5>
              <p className="branch-offcanvas-subtitle mb-0">
                Employee login credentials and profile
              </p>
            </div>
          </div>
          <EntryUniqueCode label="Staff Code" value={editing?.employeeId || uniqueCode.code} />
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
          validationSchema={userSchema(panelMode === 'create')}
          enableReinitialize
          onSubmit={async (values, helpers) => {
            try {
              const payload: Record<string, unknown> = {
                employeeName: values.employeeName.trim(),
                username: values.username.trim(),
                email: values.email.trim() || null,
                mobileNumber: values.mobileNumber.trim() || null,
                employeeId: values.employeeId.trim() || null,
                department: values.department.trim() || null,
                designation: values.designation.trim() || null,
                defaultBranchId: values.defaultBranchId || null,
                status: values.status,
              };
              if (panelMode === 'create') {
                payload.password = values.password;
                await accessUserApi.create(payload);
              } else if (editing) {
                await accessUserApi.update(editing.userId, payload);
              }
              closePanel();
              await loadRecords();
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save user.'));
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
                  <h6 className="branch-form-section-title">User Details</h6>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label branch-form-label">
                        Employee Name <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <User size={16} />
                        </span>
                        <Field
                          name="employeeName"
                          className="form-control"
                          placeholder="Full name"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="employeeName" />
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label branch-form-label">
                        Username <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <UserRound size={16} />
                        </span>
                        <Field
                          name="username"
                          className="form-control"
                          placeholder="Login username"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="username" />
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Email</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Mail size={16} />
                        </span>
                        <Field
                          name="email"
                          type="email"
                          className="form-control"
                          disabled={readOnly}
                        />
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="email" />
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Mobile Number</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Phone size={16} />
                        </span>
                        <Field name="mobileNumber" className="form-control" disabled={readOnly} />
                      </div>
                    </div>

                    {panelMode === 'create' ? (
                      <div className="col-12">
                        <label className="form-label branch-form-label">
                          Password <span className="req">*</span>
                        </label>
                        <div className="input-group branch-input-group">
                          <span className="input-group-text">
                            <KeyRound size={16} />
                          </span>
                          <Field
                            name="password"
                            type="password"
                            className="form-control"
                            autoComplete="new-password"
                          />
                        </div>
                        <div className="text-danger small">
                          <ErrorMessage name="password" />
                        </div>
                      </div>
                    ) : null}

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Employee ID</label>
                      <Field name="employeeId" className="form-control" disabled={readOnly} />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Default Branch</label>
                      <Field
                        as="select"
                        name="defaultBranchId"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select branch</option>
                        {lookups.branches.map((branch) => (
                          <option key={branch.branchId} value={String(branch.branchId)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Department</label>
                      <Field
                        as="select"
                        name="department"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select department</option>
                        {lookups.departments.map((item) => (
                          <option key={item.departmentId} value={item.departmentName}>
                            {item.departmentName}
                          </option>
                        ))}
                      </Field>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label branch-form-label">Designation</label>
                      <Field
                        as="select"
                        name="designation"
                        className="form-select"
                        disabled={readOnly}
                      >
                        <option value="">Select designation</option>
                        {lookups.designations.map((item) => (
                          <option key={item.designationId} value={item.designationName}>
                            {item.designationName}
                          </option>
                        ))}
                      </Field>
                    </div>

                    <div className="col-12">
                      <label className="form-label branch-form-label">Status</label>
                      <Field as="select" name="status" className="form-select" disabled={readOnly}>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Field>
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
                    {isSubmitting ? 'Saving...' : editing ? 'Update User' : 'Create User'}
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
