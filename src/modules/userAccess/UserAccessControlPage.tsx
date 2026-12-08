import { Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accessControlApi,
  type PermissionAction,
  type PermissionModule,
  type PermissionPage,
} from '../../services/accessControlService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/user-access/user-access-control';

type ActionColumn = 'add' | 'edit' | 'cancel' | 'delete' | 'view';

const COLUMN_LABELS: Record<ActionColumn, string> = {
  add: 'Add',
  edit: 'Edit',
  cancel: 'Cancel',
  delete: 'Delete',
  view: 'View',
};

const mapActionColumn = (actionKey: string): ActionColumn | null => {
  const key = actionKey.trim().toLowerCase();
  if (key === 'add' || key === 'create') return 'add';
  if (key === 'edit' || key === 'update') return 'edit';
  if (key === 'cancel') return 'cancel';
  if (key === 'delete' || key === 'remove') return 'delete';
  if (key === 'view' || key === 'read' || key === 'list') return 'view';
  return null;
};

const titleCase = (value: string) =>
  value
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const deriveSubModule = (page: PermissionPage, module: PermissionModule) => {
  const segment = page.pageKey.split('-')[0];
  if (segment && segment !== page.pageKey) return titleCase(segment);
  return module.moduleName;
};

const collectAllowedIds = (tree: PermissionModule[]) => {
  const ids: number[] = [];
  for (const module of tree) {
    for (const page of module.pages) {
      for (const action of page.actions) {
        if (action.allowed) ids.push(action.permissionId);
      }
    }
  }
  return ids;
};

const applyAllowedSet = (tree: PermissionModule[], allowed: Set<number>): PermissionModule[] =>
  tree.map((module) => ({
    ...module,
    pages: module.pages.map((page) => ({
      ...page,
      actions: page.actions.map((action) => ({
        ...action,
        allowed: allowed.has(action.permissionId),
      })),
    })),
  }));

const findActionForColumn = (
  page: PermissionPage,
  column: ActionColumn
): PermissionAction | undefined =>
  page.actions.find((action) => mapActionColumn(action.actionKey) === column);

type MatrixRow = {
  key: string;
  moduleName: string;
  subModuleName: string;
  screenName: string;
  page: PermissionPage;
};

export default function UserAccessControlPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [roles, setRoles] = useState<
    Array<{ roleId: number; roleCode: string; roleName: string; isActive: boolean }>
  >([]);
  const [tree, setTree] = useState<PermissionModule[]>([]);
  const [baselineIds, setBaselineIds] = useState<number[]>([]);
  const [filterRoleId, setFilterRoleId] = useState('');
  const [filterModuleKey, setFilterModuleKey] = useState('');
  const [filterSubModule, setFilterSubModule] = useState('');
  const [applied, setApplied] = useState({
    roleId: '',
    moduleKey: '',
    subModule: '',
  });
  const [matrixVisible, setMatrixVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadMatrix = useCallback(async (roleId: number) => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await accessControlApi.getMatrix(roleId);
      setRoles(result.roles);
      setTree(result.tree);
      setBaselineIds(collectAllowedIds(result.tree));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load permission matrix.'));
      setTree([]);
      setBaselineIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const result = await accessControlApi.getMatrix();
        setRoles(result.roles);
      } catch {
        setRoles([]);
      }
    })();
  }, []);

  useEffect(() => {
    if (!filterRoleId) {
      setTree([]);
      setFilterModuleKey('');
      setFilterSubModule('');
      setMatrixVisible(false);
      return;
    }
    setMatrixVisible(false);
    void loadMatrix(Number(filterRoleId));
  }, [filterRoleId, loadMatrix]);

  const selectedModule = useMemo(
    () => tree.find((module) => module.moduleKey === filterModuleKey) ?? null,
    [tree, filterModuleKey]
  );

  const subModuleOptions = useMemo(() => {
    if (!selectedModule) return [];
    const values = new Set<string>();
    for (const page of selectedModule.pages) {
      values.add(deriveSubModule(page, selectedModule));
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [selectedModule]);

  useEffect(() => {
    if (filterSubModule && !subModuleOptions.includes(filterSubModule)) {
      setFilterSubModule('');
    }
  }, [filterSubModule, subModuleOptions]);

  const matrixRows = useMemo((): MatrixRow[] => {
    if (!matrixVisible || !applied.roleId) return [];
    const module =
      tree.find((item) => item.moduleKey === applied.moduleKey) ?? null;
    if (!module) return [];

    return module.pages
      .filter((page) => deriveSubModule(page, module) === applied.subModule)
      .map((page) => ({
        key: `${module.moduleKey}:${page.pageKey}`,
        moduleName: module.moduleName,
        subModuleName: deriveSubModule(page, module),
        screenName: page.pageName,
        page,
      }));
  }, [applied, matrixVisible, tree]);

  const setActionAllowed = (permissionId: number, allowed: boolean) => {
    setTree((prev) =>
      prev.map((module) => ({
        ...module,
        pages: module.pages.map((page) => ({
          ...page,
          actions: page.actions.map((action) =>
            action.permissionId === permissionId ? { ...action, allowed } : action
          ),
        })),
      }))
    );
  };

  const toggleColumnAll = (column: ActionColumn, checked: boolean) => {
    const ids = matrixRows
      .map((row) => findActionForColumn(row.page, column)?.permissionId)
      .filter((id): id is number => typeof id === 'number');
    if (ids.length === 0) return;
    setTree((prev) => {
      const allowed = new Set(collectAllowedIds(prev));
      for (const id of ids) {
        if (checked) allowed.add(id);
        else allowed.delete(id);
      }
      return applyAllowedSet(prev, allowed);
    });
  };

  const columnAllChecked = (column: ActionColumn) => {
    const actions = matrixRows
      .map((row) => findActionForColumn(row.page, column))
      .filter((action): action is PermissionAction => Boolean(action));
    return actions.length > 0 && actions.every((action) => action.allowed);
  };

  const columnHasAny = (column: ActionColumn) =>
    matrixRows.some((row) => findActionForColumn(row.page, column));

  const handleView = () => {
    if (!filterRoleId) {
      setError('Role is required.');
      return;
    }
    if (!filterModuleKey) {
      setError('Module is required.');
      return;
    }
    if (!filterSubModule) {
      setError('Sub Module is required.');
      return;
    }
    setError(null);
    setApplied({
      roleId: filterRoleId,
      moduleKey: filterModuleKey,
      subModule: filterSubModule,
    });
    setMatrixVisible(true);
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setMatrixVisible(false);
    setFilterRoleId('');
    setFilterModuleKey('');
    setFilterSubModule('');
    setApplied({ roleId: '', moduleKey: '', subModule: '' });
    setTree([]);
    setError(null);
    setSuccess(null);
  };

  const handleCancel = () => {
    setTree((prev) => applyAllowedSet(prev, new Set(baselineIds)));
    setSuccess(null);
    setError(null);
  };

  const handleSave = async () => {
    if (!applied.roleId) {
      setError('Select a role before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const permissionIds = collectAllowedIds(tree);
      await accessControlApi.saveMatrix(Number(applied.roleId), permissionIds);
      setBaselineIds(permissionIds);
      setSuccess('Role permissions saved successfully.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save permissions.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Role Permissions List"
        description="Security → Roles → Role Permission Entry"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <h3 className="h6 mb-3 text-uppercase fw-bold">Role Permissions List</h3>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Role
            </label>
            <select
              className="form-select"
              value={filterRoleId}
              onChange={(event) => setFilterRoleId(event.target.value)}
            >
              <option value="">--Select--</option>
              {roles.map((role) => (
                <option key={role.roleId} value={String(role.roleId)}>
                  {role.roleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Module</label>
            <select
              className="form-select"
              value={filterModuleKey}
              onChange={(event) => {
                setFilterModuleKey(event.target.value);
                setFilterSubModule('');
              }}
              disabled={!filterRoleId}
            >
              <option value="">--Select--</option>
              {tree.map((module) => (
                <option key={module.moduleKey} value={module.moduleKey}>
                  {module.moduleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Sub Module</label>
            <select
              className="form-select"
              value={filterSubModule}
              onChange={(event) => setFilterSubModule(event.target.value)}
              disabled={!filterModuleKey}
            >
              <option value="">--Select--</option>
              {subModuleOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={handleView}>
              View
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        {matrixVisible ? (
          <>
            <div className="table-responsive">
              <table className="table table-sm table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Module</th>
                    <th>Sub Module</th>
                    <th>Screen</th>
                    {(Object.keys(COLUMN_LABELS) as ActionColumn[]).map((column) => (
                      <th key={column} className="text-center" style={{ width: 72 }}>
                        {COLUMN_LABELS[column]}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    <th colSpan={3} className="small text-muted">
                      Select all
                    </th>
                    {(Object.keys(COLUMN_LABELS) as ActionColumn[]).map((column) => (
                      <th key={`all-${column}`} className="text-center">
                        {columnHasAny(column) ? (
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={columnAllChecked(column)}
                            onChange={(event) => toggleColumnAll(column, event.target.checked)}
                            aria-label={`Select all ${COLUMN_LABELS[column]}`}
                          />
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="text-center text-muted py-4">
                        Loading permissions…
                      </td>
                    </tr>
                  ) : matrixRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center text-muted py-4">
                        No screens found for the selected filters.
                      </td>
                    </tr>
                  ) : (
                    matrixRows.map((row) => (
                      <tr key={row.key}>
                        <td>{row.moduleName}</td>
                        <td>{row.subModuleName}</td>
                        <td>{row.screenName}</td>
                        {(Object.keys(COLUMN_LABELS) as ActionColumn[]).map((column) => {
                          const action = findActionForColumn(row.page, column);
                          return (
                            <td key={`${row.key}-${column}`} className="text-center">
                              {action ? (
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  checked={action.allowed}
                                  onChange={(event) =>
                                    setActionAllowed(action.permissionId, event.target.checked)
                                  }
                                  aria-label={`${row.screenName} ${COLUMN_LABELS[column]}`}
                                />
                              ) : (
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  disabled
                                  checked={false}
                                  aria-hidden
                                  tabIndex={-1}
                                />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={saving || !applied.roleId}
                onClick={() => void handleSave()}
              >
                <Save size={15} />
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={handleCancel}
              >
                <X size={15} />
                Cancel
              </button>
            </div>
          </>
        ) : (
          <div className="text-muted small py-3">
            Select role, module, and sub module, then click View to manage permissions.
          </div>
        )}
      </div>
    </div>
  );
}