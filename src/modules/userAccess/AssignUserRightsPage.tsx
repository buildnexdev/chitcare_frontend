/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the assign user rights page for the user access.
 */
import {
  Copy,
  RotateCcw,
  Save,
  Search,
  Shield,
  UserRound,
} from 'lucide-react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import * as Yup from 'yup';
import { getApiMessage } from '../../services/apiEnvelope';
import { StatusBadge } from '../../components/ui';
import {
  accessControlApi,
  type AccessAssignmentRecord,
  type PermissionModule,
} from '../../services/accessControlService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

/*
 * This function is used to define the UserLookup type.
*/
type UserLookup = {
  userId: number;
  employeeName: string;
  username: string;
  employeeCode: string;
  branchId: number | null;
};

/*
 * This function is used to define the RoleLookup type.
*/
type RoleLookup = { roleId: number; roleCode: string; roleName: string };

/*
 * This function is used to define the BranchLookup type.
*/
type BranchLookup = { branchId: number; branchCode: string; branchName: string };

/*
 * This function is used to define the PermissionCatalogItem type.
*/
type PermissionCatalogItem = {
  permissionId: number;
  moduleName: string;
  pageName: string;
  actionName: string;
};

/*
 * This function is used to define the HistoryItem type.
*/
type HistoryItem = {
  assignmentId: number;
  roleName: string;
  branchName: string | null;
  status: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  updatedAt: string;
};

/*
 * This function is used to define the AssignmentFormValues type.
*/
type AssignmentFormValues = {
  userId: string;
  employeeName: string;
  roleId: string;
  branchId: string;
  effectiveFrom: string;
  effectiveTo: string;
  remarks: string;
  status: 'Active' | 'Inactive';
  additionalPermissionIds: number[];
  restrictedPermissionIds: number[];
};

/*
 * This function is used to define the emptyForm type.
*/
const emptyForm = (): AssignmentFormValues => ({
  userId: '',
  employeeName: '',
  roleId: '',
  branchId: '',
  effectiveFrom: '',
  effectiveTo: '',
  remarks: '',
  status: 'Active',
  additionalPermissionIds: [],
  restrictedPermissionIds: [],
});

const assignmentSchema = Yup.object({
  userId: Yup.string().required('User is required'),
  roleId: Yup.string().required('Role is required'),
  status: Yup.mixed<'Active' | 'Inactive'>().oneOf(['Active', 'Inactive']).required(),
});

/*
 * This function is used to define the flattenCatalog type.
*/
const flattenCatalog = (tree: PermissionModule[]): PermissionCatalogItem[] => {
  const items: PermissionCatalogItem[] = [];
  for (const module of tree) {
    for (const subModule of module.subModules ?? []) {
      for (const page of subModule.pages) {
        for (const action of page.actions) {
          items.push({
            permissionId: action.permissionId,
            moduleName: `${module.moduleName} / ${subModule.subModuleName}`,
            pageName: page.pageName,
            actionName: action.actionName,
          });
        }
      }
    }
  }
  return items;
};

/*
 * This function is used to define the permissionLabel type.
*/
const permissionLabel = (item: PermissionCatalogItem) =>
  `${item.moduleName} / ${item.pageName} / ${item.actionName}`;

/*
 * This function is used to define the AssignUserRightsPage type.
*/
export default function AssignUserRightsPage() {
  const [assignments, setAssignments] = useState<AccessAssignmentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formValues, setFormValues] = useState<AssignmentFormValues>(emptyForm());
  const [users, setUsers] = useState<UserLookup[]>([]);
  const [roles, setRoles] = useState<RoleLookup[]>([]);
  const [branches, setBranches] = useState<BranchLookup[]>([]);
  const [catalog, setCatalog] = useState<PermissionCatalogItem[]>([]);
  const [roleTree, setRoleTree] = useState<PermissionModule[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const pageSize = 10;

  const loadLookups = useCallback(async () => {
    try {
      const [lookups, matrix] = await Promise.all([
        accessControlApi.assignmentLookups() as Promise<{
          users: UserLookup[];
          roles: RoleLookup[];
          branches: BranchLookup[];
        }>,
        accessControlApi.getMatrix(),
      ]);
      setUsers(lookups.users ?? []);
      setRoles(lookups.roles ?? []);
      setBranches(lookups.branches ?? []);
      setCatalog(flattenCatalog(matrix.tree ?? []));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load lookups.'));
    }
  }, []);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await accessControlApi.listAssignments({
        page,
        pageSize,
        search: query || undefined,
      });
      setAssignments(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load assignments.'));
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const catalogMap = useMemo(() => {
    const map = new Map<number, PermissionCatalogItem>();
    for (const item of catalog) map.set(item.permissionId, item);
    return map;
  }, [catalog]);

  const resetForm = () => {
    setEditingId(null);
    setFormValues(emptyForm());
    setRoleTree([]);
    setHistory([]);
    setSuccess(null);
  };

  const loadDetail = async (assignmentId: number) => {
    setDetailLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const detail = (await accessControlApi.getAssignment(assignmentId)) as {
        assignment: AccessAssignmentRecord;
        rolePermissions: PermissionModule[];
        additionalPermissionIds: number[];
        restrictedPermissionIds: number[];
        permissionCatalog?: PermissionCatalogItem[];
        history: HistoryItem[];
      };
      const a = detail.assignment;
      setEditingId(a.assignmentId);
      setFormValues({
        userId: String(a.userId),
        employeeName: a.employeeName ?? '',
        roleId: String(a.roleId),
        branchId: a.branchId ? String(a.branchId) : '',
        effectiveFrom: a.effectiveFrom ?? '',
        effectiveTo: a.effectiveTo ?? '',
        remarks: a.remarks ?? '',
        status: a.status === 'Inactive' ? 'Inactive' : 'Active',
        additionalPermissionIds: detail.additionalPermissionIds ?? [],
        restrictedPermissionIds: detail.restrictedPermissionIds ?? [],
      });
      setRoleTree(detail.rolePermissions ?? []);
      setHistory(detail.history ?? []);
      if (detail.permissionCatalog?.length) setCatalog(detail.permissionCatalog);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load assignment detail.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCopyFromRole = async (
    roleId: string,
    setFieldValue: (field: string, value: unknown) => void
  ) => {
    if (!roleId) {
      setError('Select a role first.');
      return;
    }
    try {
      const result = await accessControlApi.copyFromRole(Number(roleId));
      setFieldValue('additionalPermissionIds', result.permissionIds ?? []);
      setFieldValue('restrictedPermissionIds', []);
      const matrix = await accessControlApi.getMatrix(Number(roleId));
      setRoleTree(matrix.tree);
      setSuccess('Role permissions copied into additional permissions.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to copy rights from role.'));
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Assign User Rights</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Map users to roles with optional permission overrides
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
              placeholder="Search assignments..."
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
      {success && <div className="alert alert-success py-2">{success}</div>}

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <Formik
            initialValues={formValues}
            validationSchema={assignmentSchema}
            enableReinitialize
            onSubmit={async (values, helpers) => {
              setError(null);
              setSuccess(null);
              try {
                const payload = {
                  userId: Number(values.userId),
                  roleId: Number(values.roleId),
                  branchId: values.branchId ? Number(values.branchId) : null,
                  effectiveFrom: values.effectiveFrom || null,
                  effectiveTo: values.effectiveTo || null,
                  remarks: values.remarks.trim() || null,
                  status: values.status,
                  additionalPermissionIds: values.additionalPermissionIds,
                  restrictedPermissionIds: values.restrictedPermissionIds,
                };
                if (editingId) {
                  await accessControlApi.updateAssignment(editingId, payload);
                  setSuccess('Assignment updated.');
                } else {
                  await accessControlApi.createAssignment(payload);
                  setSuccess('Role assigned successfully.');
                  resetForm();
                  helpers.resetForm({ values: emptyForm() });
                }
                await loadAssignments();
              } catch (err: unknown) {
                helpers.setStatus(getApiMessage(err, 'Unable to save assignment.'));
              } finally {
                helpers.setSubmitting(false);
              }
            }}
          >
            {({ values, setFieldValue, isSubmitting, status, resetForm: formikReset }) => (
              <Form>
                {status && <div className="alert alert-danger py-2">{status}</div>}
                {detailLoading ? (
                  <div className="text-muted mb-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
                ) : null}

                <section className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">User Details</h6>
                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        User <span className="req">*</span>
                      </label>
                      <Field
                        as="select"
                        name="userId"
                        className="form-select"
                        disabled={Boolean(editingId)}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const nextId = event.target.value;
                          setFieldValue('userId', nextId);
                          const user = users.find((item) => String(item.userId) === nextId);
                          setFieldValue('employeeName', user?.employeeName ?? '');
                          if (user?.branchId && !values.branchId) {
                            setFieldValue('branchId', String(user.branchId));
                          }
                        }}
                      >
                        <option value="">Select user</option>
                        {users.map((user) => (
                          <option key={user.userId} value={String(user.userId)}>
                            {user.employeeName} ({user.username})
                          </option>
                        ))}
                      </Field>
                      <div className="text-danger small">
                        <ErrorMessage name="userId" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Employee Name</label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <UserRound size={16} />
                        </span>
                        <Field name="employeeName" className="form-control" readOnly />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">
                        Assigned Role <span className="req">*</span>
                      </label>
                      <div className="input-group branch-input-group">
                        <span className="input-group-text">
                          <Shield size={16} />
                        </span>
                        <Field
                          as="select"
                          name="roleId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            setFieldValue('roleId', event.target.value);
                          }}
                        >
                          <option value="">Select role</option>
                          {roles.map((role) => (
                            <option key={role.roleId} value={String(role.roleId)}>
                              {role.roleName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="text-danger small">
                        <ErrorMessage name="roleId" />
                      </div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Branch</label>
                      <Field as="select" name="branchId" className="form-select">
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchId} value={String(branch.branchId)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Effective From</label>
                      <Field type="date" name="effectiveFrom" className="form-control" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Effective To</label>
                      <Field type="date" name="effectiveTo" className="form-control" />
                    </div>
                    <div className="col-md-8">
                      <label className="form-label branch-form-label">Remarks</label>
                      <Field as="textarea" name="remarks" className="form-control" rows={2} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label branch-form-label">Status</label>
                      <Field as="select" name="status" className="form-select">
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Field>
                    </div>
                  </div>
                </section>

                <section className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">Additional Permissions</h6>
                  <select
                    multiple
                    className="form-select"
                    style={{ minHeight: 140 }}
                    value={values.additionalPermissionIds.map(String)}
                    onChange={(event) => {
                      const selected = Array.from(event.target.selectedOptions).map((opt) =>
                        Number(opt.value)
                      );
                      setFieldValue('additionalPermissionIds', selected);
                    }}
                  >
                    {catalog.map((item) => (
                      <option key={`add-${item.permissionId}`} value={String(item.permissionId)}>
                        {permissionLabel(item)}
                      </option>
                    ))}
                  </select>
                </section>

                <section className="branch-form-section mb-3">
                  <h6 className="branch-form-section-title">Restricted Permissions</h6>
                  <select
                    multiple
                    className="form-select"
                    style={{ minHeight: 140 }}
                    value={values.restrictedPermissionIds.map(String)}
                    onChange={(event) => {
                      const selected = Array.from(event.target.selectedOptions).map((opt) =>
                        Number(opt.value)
                      );
                      setFieldValue('restrictedPermissionIds', selected);
                    }}
                  >
                    {catalog.map((item) => (
                      <option key={`deny-${item.permissionId}`} value={String(item.permissionId)}>
                        {permissionLabel(item)}
                      </option>
                    ))}
                  </select>
                </section>

                <div className="d-flex flex-wrap gap-2 mb-3">
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    {isSubmitting
                      ? 'Saving...'
                      : editingId
                        ? 'Update Assignment'
                        : 'Assign Role'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    disabled={isSubmitting}
                    onClick={() => void handleCopyFromRole(values.roleId, setFieldValue)}
                  >
                    <Copy size={16} className="me-1" />
                    Copy Rights From Role
                  </button>
                  <button type="submit" className="btn btn-success" disabled={isSubmitting}>
                    <Save size={16} className="me-1" />
                    Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      resetForm();
                      formikReset({ values: emptyForm() });
                    }}
                  >
                    <RotateCcw size={16} className="me-1" />
                    Reset
                  </button>
                </div>

                {editingId && roleTree.length > 0 ? (
                  <section className="branch-form-section mb-3">
                    <h6 className="branch-form-section-title">Role Permissions (read-only)</h6>
                    <div className="border rounded p-3 bg-light" style={{ maxHeight: 240, overflow: 'auto' }}>
                      {roleTree.map((module) => (
                        <div key={module.moduleKey} className="mb-2">
                          <div className="fw-semibold small">{module.moduleName}</div>
                          {(module.subModules ?? []).map((subModule) => (
                            <div key={`${module.moduleKey}:${subModule.subModuleKey}`} className="ps-1">
                              <div className="small fw-semibold text-secondary">
                                {subModule.subModuleName}
                              </div>
                              {subModule.pages.map((page) => {
                                const allowed = page.actions.filter((a) => a.allowed);
                                if (!allowed.length) return null;
                                return (
                                  <div key={page.pageKey} className="ps-2 small text-muted">
                                    {page.pageName}:{' '}
                                    {allowed.map((a) => a.actionName).join(', ')}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="row g-3 mt-1">
                      <div className="col-md-6">
                        <div className="small fw-semibold mb-1">Additional</div>
                        <ul className="small mb-0">
                          {values.additionalPermissionIds.length === 0 ? (
                            <li className="text-muted">None</li>
                          ) : (
                            values.additionalPermissionIds.map((id) => (
                              <li key={`sum-add-${id}`}>
                                {catalogMap.get(id)
                                  ? permissionLabel(catalogMap.get(id)!)
                                  : `Permission #${id}`}
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                      <div className="col-md-6">
                        <div className="small fw-semibold mb-1">Restricted</div>
                        <ul className="small mb-0">
                          {values.restrictedPermissionIds.length === 0 ? (
                            <li className="text-muted">None</li>
                          ) : (
                            values.restrictedPermissionIds.map((id) => (
                              <li key={`sum-deny-${id}`}>
                                {catalogMap.get(id)
                                  ? permissionLabel(catalogMap.get(id)!)
                                  : `Permission #${id}`}
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                    </div>
                  </section>
                ) : null}

                {history.length > 0 ? (
                  <section className="branch-form-section mb-0">
                    <h6 className="branch-form-section-title">Assignment History</h6>
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th className="is-center">S.No</th>
                  <th>Role</th>
                            <th>Branch</th>
                            <th>Status</th>
                            <th>From</th>
                            <th>To</th>
                            <th>Updated</th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.map((item, index) => (
                            <tr key={`${item.assignmentId}-${item.updatedAt}`}>
                      <td className="is-center">{index + 1}</td>
                              <td>{item.roleName || '-'}</td>
                              <td>{item.branchName || '-'}</td>
                              <td><StatusBadge>{item.status}</StatusBadge></td>
                              <td>{item.effectiveFrom || '-'}</td>
                              <td>{item.effectiveTo || '-'}</td>
                              <td>{item.updatedAt ? String(item.updatedAt).slice(0, 19) : '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : null}
              </Form>
            )}
          </Formik>
        </div>
      </div>

      {loading ? (
        <div className="emp-row-empty"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      ) : assignments.length === 0 ? (
        <div className="emp-row-empty">No assignments found.</div>
      ) : (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  <th>Employee</th>
                <th>Username</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Effective</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((record, index) => (
                <tr
                  key={record.assignmentId}
                  className={editingId === record.assignmentId ? 'table-active' : undefined}
                  style={{ cursor: 'pointer' }}
                  onClick={() => void loadDetail(record.assignmentId)}
                >
                  <td className="is-center">{index + 1}</td>
                  <td className="fw-semibold">{record.employeeName || '-'}</td>
                  <td>{record.username}</td>
                  <td>
                    {record.roleName}
                    {record.roleCode ? (
                      <span className="text-muted small"> ({record.roleCode})</span>
                    ) : null}
                  </td>
                  <td>{record.branchName || '-'}</td>
                  <td>
                    {(record.effectiveFrom || '-') + ' → ' + (record.effectiveTo || '-')}
                  </td>
                  <td>
                    <StatusBadge>{record.status}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {assignments.length} of {total} assignments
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
    </div>
  );
}
