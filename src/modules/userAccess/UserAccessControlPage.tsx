/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description Role permission entry for every application module and page.
 */
import { ArrowLeft, KeyRound, Save, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accessControlApi,
  type PermissionAction,
  type PermissionModule,
  type PermissionPage,
  type PermissionSubModule,
} from '../../services/accessControlService';
import { usePermissions } from '../../permissions/PermissionContext';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';
import '../../styles/security.css';

const LIST_PATH = '/user-access/user-access-control';

const ACTION_ORDER = ['view', 'add', 'edit', 'cancel', 'delete', 'export', 'print'] as const;
type ActionKey = (typeof ACTION_ORDER)[number];

const ACTION_LABELS: Record<ActionKey, string> = {
  view: 'View',
  add: 'Add',
  edit: 'Edit',
  cancel: 'Cancel',
  delete: 'Delete',
  export: 'Export',
  print: 'Print',
};

const collectAllowedIds = (tree: PermissionModule[]) => {
  const ids: number[] = [];
  for (const module of tree) {
    for (const subModule of module.subModules ?? []) {
      for (const page of subModule.pages) {
        for (const action of page.actions) {
          if (action.allowed) ids.push(action.permissionId);
        }
      }
    }
  }
  return ids;
};

const applyAllowedSet = (tree: PermissionModule[], allowed: Set<number>): PermissionModule[] =>
  tree.map((module) => ({
    ...module,
    subModules: (module.subModules ?? []).map((subModule) => ({
      ...subModule,
      pages: subModule.pages.map((page) => ({
        ...page,
        actions: page.actions.map((action) => ({
          ...action,
          allowed: allowed.has(action.permissionId),
        })),
      })),
    })),
  }));

const sameIdSet = (left: number[], right: number[]) => {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((id) => rightSet.has(id));
};

const actionOf = (page: PermissionPage, key: string) =>
  page.actions.find((action) => action.actionKey === key);

const pageCounts = (pages: PermissionPage[]) => {
  let allowed = 0;
  let available = 0;
  for (const page of pages) {
    for (const action of page.actions) {
      available += 1;
      if (action.allowed) allowed += 1;
    }
  }
  return { allowed, available };
};

const modulePages = (module: PermissionModule) =>
  (module.subModules ?? []).flatMap((subModule) => subModule.pages);

export default function UserAccessControlPage() {
  const navigate = useNavigate();
  const permissions = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const nav = resolveBackNavigation(LIST_PATH);

  const [roles, setRoles] = useState<
    Array<{ roleId: number; roleCode: string; roleName: string; isActive: boolean }>
  >([]);
  const [tree, setTree] = useState<PermissionModule[]>([]);
  const [baselineIds, setBaselineIds] = useState<number[]>([]);
  const [filterRoleId, setFilterRoleId] = useState(searchParams.get('roleId') ?? '');
  const [filterModuleKey, setFilterModuleKey] = useState('all');
  const [query, setQuery] = useState('');
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMatrix = useCallback(async (roleId: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await accessControlApi.getMatrix(roleId);
      setRoles(result.roles);
      setTree(result.tree ?? []);
      setBaselineIds(collectAllowedIds(result.tree ?? []));
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to load permission matrix.');
      setError(message);
      showNotification('Load failed', message, 'danger');
      setTree([]);
      setBaselineIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      setLoadingRoles(true);
      try {
        const result = await accessControlApi.getMatrix();
        setRoles(result.roles);
      } catch (err: unknown) {
        setRoles([]);
        setError(getApiMessage(err, 'Unable to load roles.'));
      } finally {
        setLoadingRoles(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!filterRoleId) {
      setTree([]);
      setBaselineIds([]);
      return;
    }
    void loadMatrix(Number(filterRoleId));
  }, [filterRoleId, loadMatrix]);

  const isDirty = useMemo(
    () => !sameIdSet(collectAllowedIds(tree), baselineIds),
    [tree, baselineIds]
  );

  const visibleModules = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tree
      .filter((module) => filterModuleKey === 'all' || module.moduleKey === filterModuleKey)
      .map((module) => ({
        ...module,
        subModules: (module.subModules ?? [])
          .map((subModule) => ({
            ...subModule,
            pages: subModule.pages.filter((page) => {
              if (!needle) return true;
              return (
                page.pageName.toLowerCase().includes(needle) ||
                String(page.path ?? '').toLowerCase().includes(needle) ||
                subModule.subModuleName.toLowerCase().includes(needle) ||
                module.moduleName.toLowerCase().includes(needle)
              );
            }),
          }))
          .filter((subModule) => subModule.pages.length > 0),
      }))
      .filter((module) => module.subModules.length > 0);
  }, [tree, filterModuleKey, query]);

  const visibleActions = useMemo(() => {
    const present = new Set<string>();
    for (const module of visibleModules) {
      for (const page of modulePages(module)) {
        for (const action of page.actions) present.add(action.actionKey);
      }
    }
    return ACTION_ORDER.filter((key) => present.has(key));
  }, [visibleModules]);

  const totals = useMemo(() => pageCounts(tree.flatMap(modulePages)), [tree]);
  const visibleTotals = useMemo(
    () => pageCounts(visibleModules.flatMap(modulePages)),
    [visibleModules]
  );

  const updateAllowed = (mutate: (allowed: Set<number>) => void) => {
    setTree((prev) => {
      const allowed = new Set(collectAllowedIds(prev));
      mutate(allowed);
      return applyAllowedSet(prev, allowed);
    });
  };

  const setPageAction = (page: PermissionPage, action: PermissionAction, checked: boolean) => {
    updateAllowed((allowed) => {
      if (checked) {
        allowed.add(action.permissionId);
        if (action.actionKey !== 'view') {
          const view = actionOf(page, 'view');
          if (view) allowed.add(view.permissionId);
        }
        return;
      }
      allowed.delete(action.permissionId);
      if (action.actionKey === 'view') {
        for (const item of page.actions) allowed.delete(item.permissionId);
      }
    });
  };

  const setPagesAllowed = (pages: PermissionPage[], checked: boolean, actionKey?: string) => {
    updateAllowed((allowed) => {
      for (const page of pages) {
        for (const action of page.actions) {
          if (actionKey && action.actionKey !== actionKey) continue;
          if (checked) allowed.add(action.permissionId);
          else allowed.delete(action.permissionId);
        }
        if (!checked && actionKey === 'view') {
          for (const action of page.actions) allowed.delete(action.permissionId);
        }
        if (checked && actionKey && actionKey !== 'view') {
          const view = actionOf(page, 'view');
          if (view) allowed.add(view.permissionId);
        }
      }
    });
  };

  const pagesFullyAllowed = (pages: PermissionPage[], actionKey?: string) => {
    const actions = pages.flatMap((page) =>
      page.actions.filter((action) => !actionKey || action.actionKey === actionKey)
    );
    return actions.length > 0 && actions.every((action) => action.allowed);
  };

  const confirmLeave = () =>
    !isDirty || window.confirm('You have unsaved permission changes. Leave this page?');

  const handleBack = () => {
    if (!confirmLeave()) return;
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    navigate('/user-access/role-management');
  };

  const handleDiscard = () => {
    setTree((prev) => applyAllowedSet(prev, new Set(baselineIds)));
    setError(null);
    showNotification('Changes discarded', 'Permission checkboxes restored to last saved state.', 'info');
  };

  const handleSave = async () => {
    if (!filterRoleId) {
      setError('Select a role before saving.');
      showNotification('Validation', 'Select a role before saving.', 'warning');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const permissionIds = collectAllowedIds(tree);
      await accessControlApi.saveMatrix(Number(filterRoleId), permissionIds);
      setBaselineIds(permissionIds);
      await permissions.reload();
      showNotification('Permissions saved', 'Role permissions updated for the application.', 'success');
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to save permissions.');
      setError(message);
      showNotification('Save failed', message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  const selectedRoleName =
    roles.find((role) => String(role.roleId) === filterRoleId)?.roleName ?? '';

  return (
    <div className="emp-list-page sec-perm-page">
      <header className="sec-perm-bar">
        <div className="sec-perm-bar-title">
          <span className="ui-page-header-icon" aria-hidden="true">
            <KeyRound size={18} strokeWidth={1.9} />
          </span>
          <h2>Role Permission</h2>
        </div>
        <div className="sec-perm-bar-filters">
          <label className="sec-perm-field" htmlFor="perm-role">
            <span>
              <span className="text-danger">*</span> Role
            </span>
            <select
              id="perm-role"
              className="form-select"
              value={filterRoleId}
              disabled={loadingRoles || saving}
              onChange={(event) => {
                if (
                  isDirty &&
                  !window.confirm('You have unsaved permission changes. Switch role anyway?')
                ) {
                  return;
                }
                const next = event.target.value;
                setFilterRoleId(next);
                setFilterModuleKey('all');
                setQuery('');
                if (next) setSearchParams({ roleId: next });
                else setSearchParams({});
              }}
            >
              <option value="">{loadingRoles ? 'Loading roles…' : 'Select role'}</option>
              {roles.map((role) => (
                <option key={role.roleId} value={String(role.roleId)}>
                  {role.roleName}
                  {role.isActive ? '' : ' (inactive)'}
                </option>
              ))}
            </select>
          </label>
          <label className="sec-perm-field" htmlFor="perm-module">
            <span>Module</span>
            <select
              id="perm-module"
              className="form-select"
              value={filterModuleKey}
              onChange={(event) => setFilterModuleKey(event.target.value)}
              disabled={!filterRoleId || loading || saving}
            >
              <option value="all">All modules</option>
              {tree.map((module) => (
                <option key={module.moduleKey} value={module.moduleKey}>
                  {module.moduleName}
                </option>
              ))}
            </select>
          </label>
          <label className="sec-perm-search" htmlFor="perm-search">
            <Search size={14} aria-hidden="true" />
            <input
              id="perm-search"
              className="form-control"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search page"
              disabled={!filterRoleId || loading || saving}
            />
          </label>
          <button type="button" className="btn btn-light rpt-btn" onClick={handleBack}>
            <ArrowLeft size={15} />
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary rpt-btn rpt-btn--primary"
            disabled={saving || !filterRoleId || !isDirty}
            onClick={() => void handleSave()}
          >
            {saving ? (
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
            ) : (
              <Save size={15} />
            )}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </header>
      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      {!filterRoleId ? (
        <div className="rpt-placeholder">
          <span className="rpt-placeholder-icon">
            <KeyRound size={26} strokeWidth={1.6} />
          </span>
          <strong>Select a role</strong>
          <p>Choose a role to set View, Add, Edit, Cancel, Delete, Export and Print for every application page.</p>
        </div>
      ) : null}

      {filterRoleId && loading ? (
        <div className="rpt-placeholder">
          <span className="spinner-border" role="status" aria-hidden="true" />
          <strong>Loading permissions</strong>
        </div>
      ) : null}

      {filterRoleId && !loading ? (
        <div className="sec-perm-workspace">
          <aside className="sec-perm-modules" aria-label="Modules">
            <button
              type="button"
              className={`sec-perm-module${filterModuleKey === 'all' ? ' is-active' : ''}`}
              onClick={() => setFilterModuleKey('all')}
            >
              <strong>All modules</strong>
              <span>
                {totals.allowed}/{totals.available}
              </span>
            </button>
            {tree.map((module) => {
              const count = pageCounts(modulePages(module));
              return (
                <button
                  key={module.moduleKey}
                  type="button"
                  className={`sec-perm-module${filterModuleKey === module.moduleKey ? ' is-active' : ''}`}
                  onClick={() => setFilterModuleKey(module.moduleKey)}
                >
                  <strong>{module.moduleName}</strong>
                  <span>
                    {modulePages(module).length} pages · {count.allowed}/{count.available}
                  </span>
                </button>
              );
            })}
          </aside>

          <section className="sec-perm-matrix">
            <div className="sec-perm-matrix-head">
              <div>
                <strong>{selectedRoleName || 'Role'}</strong>
                <span>
                  {visibleTotals.allowed} of {visibleTotals.available} shown permissions allowed
                  {isDirty ? ' · unsaved changes' : ''}
                </span>
              </div>
              <div className="sec-perm-matrix-tools">
                {isDirty ? <span className="sec-pill sec-pill--warning">Unsaved changes</span> : null}
                <button
                  type="button"
                  className="btn btn-light rpt-btn"
                  disabled={saving || visibleModules.length === 0}
                  onClick={() => setPagesAllowed(visibleModules.flatMap(modulePages), true)}
                >
                  Allow shown
                </button>
                <button
                  type="button"
                  className="btn btn-light rpt-btn"
                  disabled={saving || visibleModules.length === 0}
                  onClick={() => setPagesAllowed(visibleModules.flatMap(modulePages), false)}
                >
                  Clear shown
                </button>
              </div>
            </div>

            {visibleModules.length === 0 ? (
              <div className="rpt-placeholder">
                <strong>No pages match this filter</strong>
              </div>
            ) : (
              visibleModules.map((module) => (
                <div key={module.moduleKey} className="sec-perm-group">
                  {filterModuleKey === 'all' ? (
                    <h3 className="sec-perm-group-title">{module.moduleName}</h3>
                  ) : null}
                  {module.subModules.map((subModule) => (
                    <PermissionTable
                      key={`${module.moduleKey}-${subModule.subModuleKey}`}
                      subModule={subModule}
                      actions={visibleActions}
                      disabled={saving}
                      pagesFullyAllowed={pagesFullyAllowed}
                      onTogglePages={setPagesAllowed}
                      onToggleAction={setPageAction}
                    />
                  ))}
                </div>
              ))
            )}

            <div className="sec-savebar">
              <span className={`sec-savebar-note${isDirty ? ' is-dirty' : ''}`}>
                {totals.allowed} of {totals.available} permissions allowed for this role
                {isDirty ? ' · unsaved changes' : ''}
              </span>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-light rpt-btn"
                  disabled={saving || !isDirty}
                  onClick={handleDiscard}
                >
                  <X size={15} />
                  Discard
                </button>
                <button
                  type="button"
                  className="btn btn-primary rpt-btn rpt-btn--primary"
                  disabled={saving || !filterRoleId || !isDirty}
                  onClick={() => void handleSave()}
                >
                  {saving ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  ) : (
                    <Save size={15} />
                  )}
                  {saving ? 'Saving…' : 'Save Permissions'}
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function PermissionTable({
  subModule,
  actions,
  disabled,
  pagesFullyAllowed,
  onTogglePages,
  onToggleAction,
}: {
  subModule: PermissionSubModule;
  actions: ActionKey[];
  disabled: boolean;
  pagesFullyAllowed: (pages: PermissionPage[], actionKey?: string) => boolean;
  onTogglePages: (pages: PermissionPage[], checked: boolean, actionKey?: string) => void;
  onToggleAction: (page: PermissionPage, action: PermissionAction, checked: boolean) => void;
}) {
  return (
    <div className="rpt-table-wrap sec-perm-table">
      <div className="sec-perm-subhead">
        <label className="sec-matrix-page mb-0">
          <input
            type="checkbox"
            className="form-check-input"
            checked={pagesFullyAllowed(subModule.pages)}
            disabled={disabled}
            onChange={(event) => onTogglePages(subModule.pages, event.target.checked)}
          />
          <span>{subModule.subModuleName}</span>
        </label>
        <span>
          {subModule.pages.length} page{subModule.pages.length === 1 ? '' : 's'}
        </span>
      </div>
      <table className="table rpt-table sec-matrix align-middle">
        <thead>
          <tr>
            <th className="is-center">S.No</th>
            <th>Page</th>
            {actions.map((action) => (
              <th key={action} className="sec-matrix-action">
                {ACTION_LABELS[action]}
              </th>
            ))}
          </tr>
          <tr className="sec-matrix-all">
            <th />
            <th>Select all</th>
            {actions.map((action) => {
              const available = subModule.pages.some((page) => actionOf(page, action));
              return (
                <th key={`all-${action}`} className="sec-matrix-action">
                  <label className="sec-matrix-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      disabled={disabled || !available}
                      checked={available && pagesFullyAllowed(subModule.pages, action)}
                      onChange={(event) => onTogglePages(subModule.pages, event.target.checked, action)}
                      aria-label={`Select all ${ACTION_LABELS[action]}`}
                    />
                  </label>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {subModule.pages.map((page, index) => (
            <tr key={page.pageKey}>
              <td className="is-center">{index + 1}</td>
              <td>
                <label className="sec-matrix-page mb-0">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={pagesFullyAllowed([page])}
                    disabled={disabled}
                    onChange={(event) => onTogglePages([page], event.target.checked)}
                    aria-label={`Select all actions for ${page.pageName}`}
                  />
                  <span>
                    {page.pageName}
                    {page.path ? <small>{page.path}</small> : null}
                  </span>
                </label>
              </td>
              {actions.map((actionKey) => {
                const action = actionOf(page, actionKey);
                return (
                  <td key={`${page.pageKey}-${actionKey}`} className="sec-matrix-action">
                    {action ? (
                      <label className="sec-matrix-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          disabled={disabled}
                          checked={action.allowed}
                          onChange={(event) => onToggleAction(page, action, event.target.checked)}
                          aria-label={`${page.pageName} ${ACTION_LABELS[actionKey]}`}
                        />
                      </label>
                    ) : (
                      <span className="sec-matrix-na" aria-hidden="true">
                        —
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
