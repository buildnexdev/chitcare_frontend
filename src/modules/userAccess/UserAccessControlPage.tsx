/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the user access control page.
 */
import {
  ArrowLeft,
  ArrowRight,
  BadgeIndianRupee,
  Banknote,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  ClipboardList,
  Database,
  Eye,
  FileSpreadsheet,
  Gavel,
  KeyRound,
  Landmark,
  MapPinned,
  Save,
  Scale,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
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
import { ReportCard, ReportTableState } from '../reports/enrollments/reportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';

const LIST_PATH = '/user-access/user-access-control';

/*
 * This function is used to define the ActionColumn type.
*/
type ActionColumn = 'add' | 'edit' | 'cancel' | 'delete' | 'view';

/*
 * This function is used to define the Step type.
*/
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

/*
 * This function is used to define the mapActionColumn type.
*/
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

/*
 * This function is used to define the collectAllowedIds type.
*/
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

/*
 * This function is used to define the applyAllowedSet type.
*/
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

/*
 * This function is used to define the findActionForColumn type.
*/
const findActionForColumn = (
  page: PermissionPage,
  column: ActionColumn
): PermissionAction | undefined =>
  page.actions.find((action) => mapActionColumn(action.actionKey) === column);

/*
 * This function is used to define the sameIdSet type.
*/
const sameIdSet = (left: number[], right: number[]) => {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((id) => rightSet.has(id));
};

/*
 * This function is used to define the labelIcon type.
*/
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

/*
 * This function is used to define the UserAccessControlPage type.
*/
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

  const subModuleAllowed = (subModule: PermissionSubModule) => {
    let allowed = 0;
    let available = 0;
    for (const page of subModule.pages) {
      for (const column of ACTION_COLUMNS) {
        const action = findActionForColumn(page, column);
        if (!action) continue;
        available += 1;
        if (action.allowed) allowed += 1;
      }
    }
    return { allowed, available };
  };

  const matrixCounts = selectedSubModule ? subModuleAllowed(selectedSubModule) : { allowed: 0, available: 0 };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Role Permission Entry"
        description="Choose a role and module, then tick what the role can do on each page."
        icon={KeyRound}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Select Role & Module"
        subtitle="Permissions are saved per role. Users get the permissions of their role."
        icon={SlidersHorizontal}
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-lg-4 col-md-6">
            <label className="form-label" htmlFor="perm-role">
              <span className="text-danger">*</span> Role
            </label>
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
                setFilterRoleId(event.target.value);
                setFilterModuleKey('');
                setSelectedSubModuleKey('');
                setStep('filters');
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
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label" htmlFor="perm-module">
              <span className="text-danger">*</span> Module
            </label>
            <select
              id="perm-module"
              className="form-select"
              value={filterModuleKey}
              onChange={(event) => {
                setFilterModuleKey(event.target.value);
                setSelectedSubModuleKey('');
                setStep('filters');
              }}
              disabled={!filterRoleId || loading || saving}
            >
              <option value="">{loading ? 'Loading modules…' : 'Select module'}</option>
              {tree.map((module) => (
                <option key={module.moduleKey} value={module.moduleKey}>
                  {module.moduleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-12 d-flex gap-2">
            <button type="button" className="btn btn-light rpt-btn flex-fill" onClick={handleBack}>
              <ArrowLeft size={15} />
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary rpt-btn rpt-btn--primary flex-fill"
              onClick={handleView}
              disabled={!filterRoleId || !filterModuleKey || loading || saving}
            >
              {loading ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              ) : (
                <Eye size={15} />
              )}
              View
            </button>
          </div>
        </div>
      </ReportCard>

      {step === 'filters' ? (
        <div className="rpt-placeholder">
          <span className="rpt-placeholder-icon">
            <KeyRound size={26} strokeWidth={1.6} />
          </span>
          <strong>No module opened yet</strong>
          <p>
            Select a role and a module (Masters, Transactions, Utilities, Reports, Consolidation,
            Security, HR Management), then click View.
          </p>
        </div>
      ) : null}

      {step !== 'filters' && selectedModule ? (
        <ReportCard
          title={selectedSubModule ? `${selectedSubModule.subModuleName} Pages` : `${selectedModule.moduleName} Sub Modules`}
          subtitle={
            selectedSubModule
              ? 'Tick Add / Edit / Cancel / Delete / View for each page. Use the first row to tick a whole column.'
              : 'Choose a sub module to manage its page permissions.'
          }
          icon={selectedSubModule ? labelIcon(selectedSubModule.subModuleName) : labelIcon(selectedModule.moduleName)}
          actions={
            isDirty ? <span className="sec-pill sec-pill--warning">Unsaved changes</span> : null
          }
        >
          <nav className="sec-steps" aria-label="Permission path">
            <span className="sec-step">
              <Shield size={13} />
              {selectedRoleName}
            </span>
            <ChevronRight size={14} className="text-muted" />
            {selectedSubModule ? (
              <button type="button" className="sec-step" onClick={handleBack}>
                {selectedModule.moduleName}
              </button>
            ) : (
              <span className="sec-step is-active">{selectedModule.moduleName}</span>
            )}
            {selectedSubModule ? (
              <>
                <ChevronRight size={14} className="text-muted" />
                <span className="sec-step is-active">{selectedSubModule.subModuleName}</span>
              </>
            ) : null}
          </nav>

          {step === 'submodules' ? (
            <div className="sec-submodule-grid">
              {subModules.map((subModule, index) => {
                const Icon = labelIcon(subModule.subModuleName);
                const color = HUB_ICON_COLORS[index % HUB_ICON_COLORS.length];
                const count = subModule.pageCount ?? subModule.pages.length;
                const { allowed, available } = subModuleAllowed(subModule);
                return (
                  <button
                    key={subModule.subModuleKey}
                    type="button"
                    className="sec-submodule"
                    onClick={() => openSubModule(subModule)}
                  >
                    <span className="sec-submodule-icon" style={{ background: color }} aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="sec-submodule-copy">
                      <strong>{subModule.subModuleName}</strong>
                      <span>
                        {count} page{count === 1 ? '' : 's'} · {allowed}/{available} allowed
                      </span>
                    </span>
                    <ArrowRight size={16} className="sec-submodule-arrow" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : null}

          {step === 'pages' && selectedSubModule ? (
            <>
              <div className="rpt-table-wrap">
                <table className="table rpt-table sec-matrix align-middle">
                  <thead>
                    <tr>
                      <th style={{ width: 56 }}>S.No</th>
                      <th>Page</th>
                      {ACTION_COLUMNS.map((column) => (
                        <th key={column} className="sec-matrix-action">
                          {COLUMN_LABELS[column]}
                        </th>
                      ))}
                    </tr>
                    <tr className="sec-matrix-all">
                      <th />
                      <th>Select all</th>
                      {ACTION_COLUMNS.map((column) => (
                        <th key={`all-${column}`} className="sec-matrix-action">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            disabled={!columnHasAny(column)}
                            checked={columnHasAny(column) && columnAllChecked(column)}
                            onChange={(event) => toggleColumnAll(column, event.target.checked)}
                            aria-label={`Select all ${COLUMN_LABELS[column]}`}
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <ReportTableState
                      colSpan={2 + ACTION_COLUMNS.length}
                      loading={false}
                      empty={matrixPages.length === 0}
                      emptyText="No pages found for this sub module."
                    />
                    {matrixPages.map((page, index) => (
                      <tr key={page.pageKey}>
                        <td>{index + 1}</td>
                        <td>
                          <label className="sec-matrix-page mb-0">
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={rowAllChecked(page)}
                              onChange={(event) => toggleRowAll(page, event.target.checked)}
                              aria-label={`Select all actions for ${page.pageName}`}
                            />
                            <span>{page.pageName}</span>
                          </label>
                        </td>
                        {ACTION_COLUMNS.map((column) => {
                          const action = findActionForColumn(page, column);
                          return (
                            <td key={`${page.pageKey}-${column}`} className="sec-matrix-action">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                disabled={!action}
                                checked={Boolean(action?.allowed)}
                                onChange={(event) =>
                                  action && setActionAllowed(action.permissionId, event.target.checked)
                                }
                                aria-label={`${page.pageName} ${COLUMN_LABELS[column]}`}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sec-savebar">
                <span className={`sec-savebar-note${isDirty ? ' is-dirty' : ''}`}>
                  {matrixCounts.allowed} of {matrixCounts.available} permissions allowed
                  {isDirty ? ' · unsaved changes' : ''}
                </span>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-light rpt-btn"
                    disabled={saving || !isDirty}
                    onClick={handleCancel}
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
            </>
          ) : null}
        </ReportCard>
      ) : null}
    </div>
  );
}

