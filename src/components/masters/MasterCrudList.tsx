/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the master crud list for the components masters.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess, statusClass } from '../ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { usePermissions } from '../../permissions/PermissionContext';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/legal-list.css';
import '../../styles/receipt-list.css';

/*
 * This function is used to define the MasterFilterOption type.
*/
export type MasterFilterOption = { value: string; label: string };

/*
 * This function is used to define the MasterFilter type.
*/
export type MasterFilter =
  | { key: string; label: string; type: 'text'; placeholder?: string }
  | { key: string; label: string; type: 'select'; options: MasterFilterOption[]; allLabel?: string };

/*
 * This function is used to define the MasterColumn type.
*/
export type MasterColumn<T> = {
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
};

/*
 * This function is used to define the LoadArgs type.
*/
type LoadArgs = { page: number; pageSize: number; filters: Record<string, string> };

/*
 * This function is used to define the MasterCrudListProps type.
*/
type MasterCrudListProps<T> = {
  icon: ReactNode;
  title: string;
  entityLabel: string;
  basePath: string;
  addPath?: string;
  addLabel?: string;
  filters?: MasterFilter[];
  columns: MasterColumn<T>[];
  load: (args: LoadArgs) => Promise<{ data: T[]; total: number }>;
  idOf: (row: T) => number;
  nameOf: (row: T) => string;
  statusOf: (row: T) => string;
  activate?: (id: number) => Promise<unknown>;
  deactivate?: (id: number) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
  canToggle?: (row: T) => boolean;
  canDelete?: (row: T) => boolean;
  hasView?: boolean;
  defaultPageSize?: number;
  summary?: ReactNode;
  /** Member-receipt list chrome: unlabeled single-row filters and action columns first. */
  classic?: boolean;
};

/*
 * This function is used to define the PendingAction type.
*/
type PendingAction<T> = { kind: 'toggle' | 'delete'; row: T } | null;

const PAGE_SIZES = [10, 25, 50, 100];

/*
 * This function is used to define the masterStatusClass type.
*/
export const masterStatusClass = (status: string | null | undefined) => statusClass(status);

/*
 * This function is used to define the MasterStack type.
*/
export function MasterStack({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="enr-stack">
      <span className="enr-stack-title">{title}</span>
      {sub ? <span className="enr-stack-sub">{sub}</span> : null}
    </div>
  );
}

/*
 * This function is used to define the MasterCrudList type.
*/
export default function MasterCrudList<T>({
  icon,
  title,
  entityLabel,
  basePath,
  addPath,
  addLabel,
  filters = [],
  columns,
  load,
  idOf,
  nameOf,
  statusOf,
  activate,
  deactivate,
  remove,
  canToggle,
  canDelete,
  hasView = false,
  defaultPageSize = 25,
  summary,
  classic = false,
}: MasterCrudListProps<T>) {
  const navigate = useNavigate();
  const location = useLocation();
  const { can } = usePermissions();
  const permissionPath = addPath?.replace(/\/add$/, '') || basePath;
  const canAdd = can(addPath ?? `${basePath}/add`, 'add') || can(permissionPath, 'add');
  const canEdit = can(permissionPath, 'edit');
  const canDeleteRow = can(permissionPath, 'delete');
  const canCancel = can(permissionPath, 'cancel');
  const emptyFilters = useMemo(
    () => Object.fromEntries(filters.map((filter) => [filter.key, ''])) as Record<string, string>,
    [filters]
  );

  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );
  const [records, setRecords] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [draft, setDraft] = useState<Record<string, string>>(emptyFilters);
  const [applied, setApplied] = useState<Record<string, string>>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pending, setPending] = useState<PendingAction<T>>(null);

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await load({ page, pageSize, filters: applied });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, `Unable to load ${entityLabel}s.`));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  const applyFilters = () => {
    setPage(1);
    setApplied(
      Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()]))
    );
  };

  const clearFilters = () => {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
    setPage(1);
  };

  const hasFilters = Object.values(applied).some(Boolean);
  const isActive = (row: T) => statusOf(row).toLowerCase() === 'active';
  const showToggle = Boolean(activate && deactivate) && canCancel;
  const showDelete = Boolean(remove) && canDeleteRow;
  const label = entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1);

  const runPending = async () => {
    if (!pending) return;
    const { kind, row } = pending;
    const id = idOf(row);
    setBusyId(id);
    try {
      if (kind === 'delete') {
        await remove?.(id);
        notifySuccess(`${label} deleted.`);
        setPending(null);
        if (records.length === 1 && page > 1) {
          setPage(page - 1);
          return;
        }
      } else if (isActive(row)) {
        await deactivate?.(id);
        notifySuccess(`${label} deactivated.`);
      } else {
        await activate?.(id);
        notifySuccess(`${label} activated.`);
      }
      setPending(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        kind === 'delete' ? 'Delete failed' : 'Status update failed',
        getApiMessage(err, `Unable to update ${entityLabel}.`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const columnCount =
    1 + columns.length + 1 + (hasView ? 1 : 0) + (canEdit ? 1 : 0) + (showToggle ? 1 : 0) + (showDelete ? 1 : 0);

  const pendingName = pending ? nameOf(pending.row) : '';
  const pendingIsDeactivate = pending?.kind === 'toggle' && isActive(pending.row);

  const filterControls = filters.length ? (
    <>
      {filters.map((filter) =>
        filter.type === 'select' ? (
          <label
            key={filter.key}
            className={classic ? 'cg-filter-field' : 'mc-head-field'}
            title={filter.label}
          >
            <select
              aria-label={filter.label}
              value={draft[filter.key] ?? ''}
              onChange={(event) =>
                setDraft((current) => ({ ...current, [filter.key]: event.target.value }))
              }
            >
              <option value="">{filter.allLabel ?? 'All'}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label
            key={filter.key}
            className={classic ? 'cg-filter-field' : 'mc-head-field mc-search-input is-search'}
            title={filter.label}
          >
            {classic ? null : <Search size={14} aria-hidden="true" />}
            <input
              aria-label={filter.label}
              value={draft[filter.key] ?? ''}
              placeholder={filter.placeholder ?? filter.label}
              onChange={(event) =>
                setDraft((current) => ({ ...current, [filter.key]: event.target.value }))
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyFilters();
              }}
            />
          </label>
        )
      )}
      {classic ? null : (
        <>
          <button type="button" className="cg-view-btn" onClick={applyFilters}>
            View
          </button>
          {hasFilters ? (
            <button
              type="button"
              className="mc-clear-btn"
              title="Clear filters"
              onClick={clearFilters}
            >
              <RotateCcw size={14} />
              Clear
            </button>
          ) : null}
        </>
      )}
    </>
  ) : null;

  const actionHeads = (
    <>
      {hasView ? <th className="is-center">View</th> : null}
      {canEdit ? <th className="is-center">Edit</th> : null}
      {showToggle ? <th className="is-center">Active</th> : null}
      {showDelete ? <th className="is-center">Delete</th> : null}
    </>
  );

  return (
    <div
      className={
        classic
          ? 'cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--legal cg-list-page--receipt'
          : 'cg-list-page'
      }
    >
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              {icon}
            </span>
            <h2 className="cg-list-title">{title}</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          {filterControls ? (
            <div className={classic ? 'cg-list-filters' : 'mc-head-filters'}>{filterControls}</div>
          ) : null}
          <div className="cg-list-header-right">
            {classic ? (
              <>
                <button type="button" className="cg-view-btn" onClick={applyFilters}>
                  View
                </button>
                {hasFilters ? (
                  <button
                    type="button"
                    className="mc-clear-btn"
                    title="Clear filters"
                    onClick={clearFilters}
                  >
                    <RotateCcw size={14} />
                    Clear
                  </button>
                ) : null}
              </>
            ) : null}
            {classic ? summary : null}
            {canAdd ? (
              <button
                type="button"
                className="cg-list-add-btn"
                onClick={() => navigate(addPath ?? `${basePath}/add`)}
              >
                <Plus size={16} />
                {addLabel ?? `Add ${label}`}
              </button>
            ) : null}
          </div>
        </header>

        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        {classic ? null : summary}

        <div className="cg-table-wrap lv-table-wrap">
          <table className={`cg-table enr-table lv-table${classic ? ' cg-table--legacy' : ''}`}>
            <thead>
              <tr>
                {classic ? actionHeads : null}
                <th className="is-center">S.No</th>
                {columns.map((column) => (
                  <th key={column.header} className={column.className}>
                    {column.header}
                  </th>
                ))}
                <th>Status</th>
                {classic ? null : actionHeads}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    <LoadingSpinner label={`Loading ${entityLabel}s…`} size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    No {entityLabel}s found{hasFilters ? ' for the selected filters' : ''}.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => {
                  const id = idOf(row);
                  const status = statusOf(row);
                  const toggleAllowed = canToggle ? canToggle(row) : true;
                  const deleteAllowed = canDelete ? canDelete(row) : true;
                  const actionCells = (
                    <>
                      {hasView ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-view"
                            title="View"
                            onClick={() => navigate(`${basePath}/${id}/view`)}
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                      ) : null}
                      {canEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title="Edit"
                            onClick={() => navigate(`${basePath}/${id}/edit`)}
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      ) : null}
                      {showToggle ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className={`cg-action-btn ${isActive(row) ? 'is-close' : 'is-edit'}`}
                            title={
                              toggleAllowed
                                ? isActive(row)
                                  ? 'Deactivate'
                                  : 'Activate'
                                : 'System record — cannot change status'
                            }
                            disabled={busyId === id || !toggleAllowed}
                            onClick={() => setPending({ kind: 'toggle', row })}
                          >
                            <Power size={14} />
                          </button>
                        </td>
                      ) : null}
                      {showDelete ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-close"
                            title={deleteAllowed ? 'Delete' : 'System record — cannot delete'}
                            disabled={busyId === id || !deleteAllowed}
                            onClick={() => setPending({ kind: 'delete', row })}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      ) : null}
                    </>
                  );
                  return (
                    <tr key={id}>
                      {classic ? actionCells : null}
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      {columns.map((column) => (
                        <td key={column.header} className={column.className}>
                          {column.render(row)}
                        </td>
                      ))}
                      <td>
                        <span className={`enr-status ${masterStatusClass(status)}`}>
                          {status || '—'}
                        </span>
                      </td>
                      {classic ? null : actionCells}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {from}-{to} of {total}
          </div>
          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div className="cg-pager">
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage(1)}
                title="First page"
              >
                <ChevronFirst size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                title="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                title="Next page"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        title={
          pending?.kind === 'delete'
            ? `Delete ${label}`
            : pendingIsDeactivate
              ? `Deactivate ${label}`
              : `Activate ${label}`
        }
        message={
          pending
            ? pending.kind === 'delete'
              ? `Delete ${entityLabel} "${pendingName}"? It will no longer be shown.`
              : `${pendingIsDeactivate ? 'Deactivate' : 'Activate'} ${entityLabel} "${pendingName}"?`
            : ''
        }
        confirmLabel={
          pending?.kind === 'delete' ? 'Delete' : pendingIsDeactivate ? 'Deactivate' : 'Activate'
        }
        danger={pending?.kind === 'delete' || pendingIsDeactivate}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPending(null);
        }}
        onConfirm={() => {
          void runPending();
        }}
      />
    </div>
  );
}
