import {
  ArrowLeft,
  ArrowRight,
  BadgeIndianRupee,
  Banknote,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Gavel,
  Landmark,
  MapPinned,
  Save,
  Scale,
  Shield,
  ShieldCheck,
  UserRoundCog,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accessControlApi,
  type PermissionAction,
  type PermissionModule,
  type PermissionPage,
  type PermissionSubModule,
} from '../../services/accessControlService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';
import '../../styles/section-hub.css';

const LIST_PATH = '/user-access/user-access-control';

type ActionColumn = 'add' | 'edit' | 'cancel' | 'delete' | 'view';
type Step = 'filters' | 'submodules' | 'pages';

const COLUMN_LABELS: Record<ActionColumn, string> = {
  add: 'Add',
  edit: 'Edit',
  cancel: 'Cancel',
  delete: 'Delete',
  view: 'View',
};

const ACTION_COLUMNS = Object.keys(COLUMN_LABELS) as ActionColumn[];

const HUB_ICON_COLORS = [
  '#1d4ed8',
  '#15803d',
  '#b91c1c',
  '#7e22ce',
  '#c2410c',
  '#0f766e',
  '#4338ca',
  '#be185d',
  '#1e40af',
  '#0369a1',
];

const mapActionColumn = (actionKey: string): ActionColumn | null => {
  const key = actionKey.trim().toLowerCase();
  if (key === 'add' || key === 'create') return 'add';
  if (key === 'edit' || key === 'update') return 'edit';
  if (key === 'cancel') return 'cancel';
  if (key === 'delete' || key === 'remove') return 'delete';
  if (key === 'view' || key === 'read' || key === 'list' || key === 'export' || key === 'print') {
    return key === 'view' || key === 'read' || key === 'list' ? 'view' : null;
  }
  return null;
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

const findActionForColumn = (
  page: PermissionPage,
  column: ActionColumn
): PermissionAction | undefined =>
  page.actions.find((action) => mapActionColumn(action.actionKey) === column);

const sameIdSet = (left: number[], right: number[]) => {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((id) => rightSet.has(id));
};

const labelIcon = (label: string): LucideIcon => {
  const key = label.toLowerCase();
  if (key.includes('member') || key.includes('enrol') || key.includes('subscriber')) return Users;
  if (key.includes('guarantor') || key.includes('surety')) return ShieldCheck;
  if (key.includes('agent')) return UserRoundCog;
  if (key.includes('account') || key.includes('journal') || key.includes('voucher')) return Landmark;
  if (key.includes('staff') || key.includes('employee') || key.includes('payroll') || key.includes('salary')) {
    return BriefcaseBusiness;
  }
  if (key.includes('suite') || key.includes('court') || key.includes('legal') || key.includes('advocate')) {
    return Scale;
  }
  if (
    key.includes('place') ||
    key.includes('country') ||
    key.includes('state') ||
    key.includes('city') ||
    key.includes('area') ||
    key.includes('route') ||
    key.includes('district')
  ) {
    return MapPinned;
  }
  if (key.includes('bank')) return Banknote;
  if (key.includes('auction') || key.includes('bid')) return Gavel;
  if (key.includes('branch')) return Building2;
  if (key.includes('report') || key.includes('consolidation') || key.includes('notice')) {
    return FileSpreadsheet;
  }
  if (key.includes('collection') || key.includes('receipt') || key.includes('payment')) {
    return BadgeIndianRupee;
  }
  if (key.includes('role') || key.includes('permission') || key.includes('security') || key.includes('user')) {
    return Shield;
  }
  if (key.includes('attendance') || key.includes('leave')) return ClipboardList;
  return Database;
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
  const [selectedSubModuleKey, setSelectedSubModuleKey] = useState('');
  const [step, setStep] = useState<Step>('filters');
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
      setFilterModuleKey('');
      setSelectedSubModuleKey('');
      setStep('filters');
      return;
    }
    setStep('filters');
    setSelectedSubModuleKey('');
    void loadMatrix(Number(filterRoleId));
  }, [filterRoleId, loadMatrix]);

  const selectedModule = useMemo(
    () => tree.find((module) => module.moduleKey === filterModuleKey) ?? null,
    [tree, filterModuleKey]
  );

  const subModules = selectedModule?.subModules ?? [];

  const selectedSubModule = useMemo(
    () => subModules.find((item) => item.subModuleKey === selectedSubModuleKey) ?? null,
    [subModules, selectedSubModuleKey]
  );

  const matrixPages = selectedSubModule?.pages ?? [];

  const isDirty = useMemo(
    () => !sameIdSet(collectAllowedIds(tree), baselineIds),
    [tree, baselineIds]
  );

  const setActionAllowed = (permissionId: number, allowed: boolean) => {
    setTree((prev) =>
      prev.map((module) => ({
        ...module,
        subModules: (module.subModules ?? []).map((subModule) => ({
          ...subModule,
          pages: subModule.pages.map((page) => ({
            ...page,
            actions: page.actions.map((action) =>
              action.permissionId === permissionId ? { ...action, allowed } : action
            ),
          })),
        })),
      }))
    );
  };

  const toggleColumnAll = (column: ActionColumn, checked: boolean) => {
    const ids = matrixPages
      .map((page) => findActionForColumn(page, column)?.permissionId)
      .filter((id): id is number => typeof id === 'number');
    if (!ids.length) return;
    setTree((prev) => {
      const allowed = new Set(collectAllowedIds(prev));
      for (const id of ids) {
        if (checked) allowed.add(id);
        else allowed.delete(id);
      }
      return applyAllowedSet(prev, allowed);
    });
  };

  const toggleRowAll = (page: PermissionPage, checked: boolean) => {
    const ids = ACTION_COLUMNS.map((column) => findActionForColumn(page, column)?.permissionId).filter(
      (id): id is number => typeof id === 'number'
    );
    if (!ids.length) return;
    setTree((prev) => {
      const allowed = new Set(collectAllowedIds(prev));
      for (const id of ids) {
        if (checked) allowed.add(id);
        else allowed.delete(id);
      }
      return applyAllowedSet(prev, allowed);
    });
  };

  const rowAllChecked = (page: PermissionPage) => {
    const actions = ACTION_COLUMNS.map((column) => findActionForColumn(page, column)).filter(
      (action): action is PermissionAction => Boolean(action)
    );
    return actions.length > 0 && actions.every((action) => action.allowed);
  };

  const columnAllChecked = (column: ActionColumn) => {
    const actions = matrixPages
      .map((page) => findActionForColumn(page, column))
      .filter((action): action is PermissionAction => Boolean(action));
    return actions.length > 0 && actions.every((action) => action.allowed);
  };

  const columnHasAny = (column: ActionColumn) =>
    matrixPages.some((page) => findActionForColumn(page, column));

  const handleView = () => {
    if (!filterRoleId) {
      setError('Role is required.');
      showNotification('Validation', 'Role is required.', 'warning');
      return;
    }
    if (!filterModuleKey) {
      setError('Module is required.');
      showNotification('Validation', 'Module is required.', 'warning');
      return;
    }
    if (loading) {
      showNotification('Please wait', 'Permission matrix is still loading.', 'warning');
      return;
    }
    if (!selectedModule || selectedModule.subModules.length === 0) {
      setError('No sub modules found for the selected module.');
      showNotification('No data', 'No sub modules found for the selected module.', 'warning');
      return;
    }
    setError(null);
    setSelectedSubModuleKey('');
    setStep('submodules');
  };

  const openSubModule = (subModule: PermissionSubModule) => {
    setSelectedSubModuleKey(subModule.subModuleKey);
    setStep('pages');
  };

  const handleBack = () => {
    if (step === 'pages') {
      setSelectedSubModuleKey('');
      setStep('submodules');
      return;
    }
    if (step === 'submodules') {
      setStep('filters');
      return;
    }
    if (isDirty && !window.confirm('You have unsaved permission changes. Leave this page?')) {
      return;
    }
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterRoleId('');
    setFilterModuleKey('');
    setSelectedSubModuleKey('');
    setTree([]);
    setBaselineIds([]);
    setError(null);
  };

  const handleCancel = () => {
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
      showNotification('Permissions saved', 'Role permissions updated successfully.', 'success');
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
    <div className="emp-list-page">
      <PageHeader
        title="Role Permissions List"
        description="Security → Roles → Role Permission Entry"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h3 className="h6 mb-0 text-uppercase fw-bold">Role Permissions List</h3>
            {selectedRoleName ? (
              <span className="badge text-bg-primary-subtle border text-primary-emphasis px-2 py-1">
                Role: {selectedRoleName}
              </span>
            ) : null}
            {isDirty ? (
              <span className="badge text-bg-warning-subtle border text-warning-emphasis px-2 py-1">
                Unsaved changes
              </span>
            ) : null}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Role
            </label>
            <select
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
                setFilterRoleId(event.target.value);
                setFilterModuleKey('');
                setSelectedSubModuleKey('');
                setStep('filters');
              }}
            >
              <option value="">--Select--</option>
              {roles.map((role) => (
                <option key={role.roleId} value={String(role.roleId)}>
                  {role.roleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Module
            </label>
            <select
              className="form-select"
              value={filterModuleKey}
              onChange={(event) => {
                setFilterModuleKey(event.target.value);
                setSelectedSubModuleKey('');
                setStep('filters');
              }}
              disabled={!filterRoleId || loading || saving}
            >
              <option value="">--Select--</option>
              {tree.map((module) => (
                <option key={module.moduleKey} value={module.moduleKey}>
                  {module.moduleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button
              type="button"
              className="btn btn-success"
              onClick={handleView}
              disabled={!filterRoleId || !filterModuleKey || loading || saving}
            >
              {loading ? 'Loading…' : 'View'}
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        {loading && filterRoleId ? (
          <div className="ui-inline-loader mb-3" role="status" aria-label="Loading">
            <span className="ui-loading-spinner-ring" aria-hidden="true" />
            <span>Loading permissions…</span>
          </div>
        ) : null}

        {step === 'filters' ? (
          <div className="text-muted small py-3">
            Select Role and Module (Masters, Transactions, Utilities, Reports, Consolidation, Security,
            HR Management), then click View to open sub modules.
          </div>
        ) : null}

        {step === 'submodules' && selectedModule ? (
          <div className="section-hub" style={{ padding: 0 }}>
            <div className="section-hub-header mb-3">
              <div className="section-hub-header-main">
                <div>
                  <div className="section-hub-kicker">
                    <button type="button" className="btn btn-link p-0 section-hub-back" onClick={handleBack}>
                      <ArrowLeft size={14} /> Back
                    </button>
                    <span> / {selectedModule.moduleName}</span>
                  </div>
                  <h4 className="section-hub-title mb-1">Sub Modules</h4>
                  <p className="section-hub-desc mb-0">
                    Choose a sub module to manage page permissions.
                  </p>
                </div>
              </div>
              <div className="section-hub-header-meta">
                <span className="section-hub-count">{subModules.length} groups</span>
              </div>
            </div>

            <div className={`section-hub-grid${subModules.length > 8 ? ' is-dense' : ''}`}>
              {subModules.map((subModule, index) => {
                const Icon = labelIcon(subModule.subModuleName);
                const color = HUB_ICON_COLORS[index % HUB_ICON_COLORS.length];
                const count = subModule.pageCount ?? subModule.pages.length;
                return (
                  <button
                    key={subModule.subModuleKey}
                    type="button"
                    className="section-hub-card text-start"
                    onClick={() => openSubModule(subModule)}
                  >
                    <span className="section-hub-icon" style={{ background: color }} aria-hidden="true">
                      <Icon size={18} color="#fff" />
                    </span>
                    <span className="section-hub-copy">
                      <strong>{subModule.subModuleName}</strong>
                      <span>
                        {count} page{count === 1 ? '' : 's'} available
                      </span>
                    </span>
                    <ArrowRight size={16} className="section-hub-arrow" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 'pages' && selectedModule && selectedSubModule ? (
          <>
            <div className="section-hub-header mb-3">
              <div className="section-hub-header-main">
                <div>
                  <div className="section-hub-kicker">
                    <button type="button" className="btn btn-link p-0 section-hub-back" onClick={handleBack}>
                      <ArrowLeft size={14} /> Back to sub modules
                    </button>
                    <span>
                      {' '}
                      / {selectedModule.moduleName} / {selectedSubModule.subModuleName}
                    </span>
                  </div>
                  <h4 className="section-hub-title mb-1">{selectedSubModule.subModuleName} Pages</h4>
                  <p className="section-hub-desc mb-0">
                    Enable Add / Edit / Cancel / Delete / View for each page.
                  </p>
                </div>
              </div>
              <div className="section-hub-header-meta">
                <span className="section-hub-count">{matrixPages.length} pages</span>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-sm table-bordered table-hover align-middle mb-0 branch-list-table">
                <thead className="table-light">
                  <tr>
                    <th>Module</th>
                    <th>Sub Module</th>
                    <th>Page</th>
                    {ACTION_COLUMNS.map((column) => (
                      <th key={column} className="text-center" style={{ width: 72 }}>
                        {COLUMN_LABELS[column]}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    <th colSpan={3} className="small text-muted">
                      Select all
                    </th>
                    {ACTION_COLUMNS.map((column) => (
                      <th key={`all-${column}`} className="text-center">
                        {columnHasAny(column) ? (
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={columnAllChecked(column)}
                            onChange={(event) => toggleColumnAll(column, event.target.checked)}
                            aria-label={`Select all ${COLUMN_LABELS[column]}`}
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
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixPages.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center text-muted py-4">
                        No pages found for this sub module.
                      </td>
                    </tr>
                  ) : (
                    matrixPages.map((page) => (
                      <tr key={page.pageKey}>
                        <td>{selectedModule.moduleName}</td>
                        <td>{selectedSubModule.subModuleName}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <input
                              type="checkbox"
                              className="form-check-input m-0"
                              checked={rowAllChecked(page)}
                              onChange={(event) => toggleRowAll(page, event.target.checked)}
                              aria-label={`Select all actions for ${page.pageName}`}
                            />
                            <span>{page.pageName}</span>
                          </div>
                        </td>
                        {ACTION_COLUMNS.map((column) => {
                          const action = findActionForColumn(page, column);
                          return (
                            <td key={`${page.pageKey}-${column}`} className="text-center">
                              {action ? (
                                <input
                                  type="checkbox"
                                  className="form-check-input"
                                  checked={action.allowed}
                                  onChange={(event) =>
                                    setActionAllowed(action.permissionId, event.target.checked)
                                  }
                                  aria-label={`${page.pageName} ${COLUMN_LABELS[column]}`}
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

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
              <div className="small text-muted fw-semibold">
                Showing {matrixPages.length} page{matrixPages.length === 1 ? '' : 's'}
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  disabled={saving || !filterRoleId || !isDirty}
                  onClick={() => void handleSave()}
                >
                  <Save size={15} />
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                  disabled={saving || !isDirty}
                  onClick={handleCancel}
                >
                  <X size={15} />
                  Cancel
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
