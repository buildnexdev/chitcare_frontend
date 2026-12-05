import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Save,
  Shield,
  Square,
  UnfoldHorizontal,
  FoldHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accessControlApi,
  type PermissionModule,
} from '../../services/accessControlService';
import '../../styles/employee-form.css';
import '../../styles/employee-list.css';

type RoleOption = { roleId: number; roleCode: string; roleName: string; isActive: boolean };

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

const allPermissionIds = (tree: PermissionModule[]) => {
  const ids: number[] = [];
  for (const module of tree) {
    for (const page of module.pages) {
      for (const action of page.actions) ids.push(action.permissionId);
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

export default function UserAccessControlPage() {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [roleId, setRoleId] = useState<number | ''>('');
  const [tree, setTree] = useState<PermissionModule[]>([]);
  const [baselineIds, setBaselineIds] = useState<number[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadMatrix = useCallback(async (selectedRoleId?: number) => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await accessControlApi.getMatrix(selectedRoleId);
      setRoles(result.roles);
      setTree(result.tree);
      setBaselineIds(collectAllowedIds(result.tree));
      const nextRole =
        selectedRoleId ??
        result.selectedRoleId ??
        (result.roles[0] ? result.roles[0].roleId : '');
      setRoleId(nextRole || '');
      setExpanded(new Set(result.tree.map((module) => module.moduleKey)));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load permission matrix.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatrix();
  }, [loadMatrix]);

  const selectedCount = useMemo(() => collectAllowedIds(tree).length, [tree]);
  const totalCount = useMemo(() => allPermissionIds(tree).length, [tree]);

  const toggleModule = (moduleKey: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(moduleKey)) next.delete(moduleKey);
      else next.add(moduleKey);
      return next;
    });
  };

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

  const selectAll = () => setTree((prev) => applyAllowedSet(prev, new Set(allPermissionIds(prev))));
  const clearAll = () => setTree((prev) => applyAllowedSet(prev, new Set()));
  const expandAll = () => setExpanded(new Set(tree.map((module) => module.moduleKey)));
  const collapseAll = () => setExpanded(new Set());
  const resetPermissions = () => setTree((prev) => applyAllowedSet(prev, new Set(baselineIds)));

  const handleRoleChange = (value: string) => {
    const next = value ? Number(value) : '';
    setRoleId(next);
    if (next) void loadMatrix(next);
  };

  const handleSave = async () => {
    if (!roleId) {
      setError('Select a role before saving permissions.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const permissionIds = collectAllowedIds(tree);
      await accessControlApi.saveMatrix(Number(roleId), permissionIds);
      setBaselineIds(permissionIds);
      setSuccess('Permissions saved successfully.');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save permissions.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">User Access Control</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Assign module and page permissions by role
          </p>
        </div>
        <div className="page-header-actions">
          <span className="text-muted small align-self-center">
            {selectedCount} / {totalCount} selected
          </span>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {success && <div className="alert alert-success py-2">{success}</div>}

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label branch-form-label">Role</label>
              <div className="input-group branch-input-group">
                <span className="input-group-text">
                  <Shield size={16} />
                </span>
                <select
                  className="form-select"
                  value={roleId === '' ? '' : String(roleId)}
                  onChange={(event) => handleRoleChange(event.target.value)}
                >
                  <option value="">Select role</option>
                  {roles.map((role) => (
                    <option key={role.roleId} value={String(role.roleId)}>
                      {role.roleName} ({role.roleCode})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="col-md-8">
              <div className="d-flex flex-wrap gap-2 justify-content-md-end">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={selectAll}>
                  <CheckSquare size={14} className="me-1" />
                  Select All
                </button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={clearAll}>
                  <Square size={14} className="me-1" />
                  Clear All
                </button>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={expandAll}>
                  <UnfoldHorizontal size={14} className="me-1" />
                  Expand All
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={collapseAll}
                >
                  <FoldHorizontal size={14} className="me-1" />
                  Collapse All
                </button>
                <button
                  type="button"
                  className="btn btn-outline-warning btn-sm"
                  onClick={resetPermissions}
                >
                  <RotateCcw size={14} className="me-1" />
                  Reset Permissions
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={saving || !roleId}
                  onClick={() => void handleSave()}
                >
                  <Save size={14} className="me-1" />
                  {saving ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="emp-row-empty">Loading permission matrix...</div>
      ) : tree.length === 0 ? (
        <div className="emp-row-empty">No permissions found in catalog.</div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {tree.map((module) => {
            const isOpen = expanded.has(module.moduleKey);
            return (
              <div key={module.moduleKey} className="card border shadow-sm">
                <button
                  type="button"
                  className="btn btn-light text-start d-flex align-items-center gap-2 rounded-0 border-0 border-bottom px-3 py-2"
                  onClick={() => toggleModule(module.moduleKey)}
                >
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <span className="fw-semibold">{module.moduleName}</span>
                  <span className="text-muted small ms-auto">
                    {module.pages.length} page{module.pages.length === 1 ? '' : 's'}
                  </span>
                </button>
                {isOpen ? (
                  <div className="card-body py-2">
                    {module.pages.map((page) => (
                      <div key={page.pageKey} className="mb-3">
                        <div className="fw-semibold small mb-2">{page.pageName}</div>
                        <div className="d-flex flex-wrap gap-3 ps-2">
                          {page.actions.map((action) => (
                            <div className="form-check" key={action.permissionId}>
                              <input
                                className="form-check-input"
                                type="checkbox"
                                id={`perm-${action.permissionId}`}
                                checked={action.allowed}
                                onChange={(event) =>
                                  setActionAllowed(action.permissionId, event.target.checked)
                                }
                              />
                              <label
                                className="form-check-label"
                                htmlFor={`perm-${action.permissionId}`}
                              >
                                {action.actionName}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
