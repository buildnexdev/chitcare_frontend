/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the txn list page for the components transactions.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess, statusClass } from '../ui';
import TxnWhatsAppButton from './TxnWhatsAppButton';
import { getApiMessage } from '../../services/apiEnvelope';
import { useListPermissions } from '../../permissions/useListPermissions';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/legal-list.css';
import '../../styles/receipt-list.css';

/*
 * This function is used to define the TxnOption type.
*/
export type TxnOption = { value: string; label: string };

/*
 * This function is used to define the TxnFilter type.
*/
export type TxnFilter =
  | {
      key: string;
      label: string;
      type: 'select';
      options: TxnOption[];
      allLabel?: string;
    }
  | {
      key: string;
      label: string;
      type: 'text';
      placeholder?: string;
      suggestions?: string[];
      numeric?: boolean;
    };

/*
 * This function is used to define the TxnColumn type.
*/
export type TxnColumn<T> = {
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
};

/*
 * This function is used to define the TxnStatus type.
*/
export type TxnStatus = { label: string; tone: 'active' | 'inactive' | 'pending' | 'draft' | 'info' | 'default' };

/*
 * This function is used to define the TxnRowAction type.
*/
export type TxnRowAction<T> = {
  key: string;
  header: string;
  title: string | ((row: T) => string);
  icon: ReactNode;
  tone?: 'edit' | 'view' | 'close';
  disabled?: (row: T) => boolean;
  /** Plain action (navigate, print…). */
  onClick?: (row: T) => void;
  /** Destructive action: shows a confirm dialog, runs, notifies and reloads. */
  confirm?: {
    title: string;
    message: (row: T) => string;
    confirmLabel: string;
    run: (row: T) => Promise<unknown>;
    success: (row: T) => string;
  };
};

/*
 * This function is used to define the TxnLoadArgs type.
*/
export type TxnLoadArgs = {
  page: number;
  pageSize: number;
  branchId?: number;
  groupId?: number;
  dateFrom?: string;
  dateTo?: string;
  filters: Record<string, string>;
};

/*
 * This function is used to define the DateRangeKey type.
*/
type DateRangeKey = 'today' | 'this-month' | 'current-year' | 'previous-year' | 'custom' | 'all';

const DATE_RANGES: Array<{ id: DateRangeKey; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'this-month', label: 'This Month' },
  { id: 'current-year', label: 'Current Year' },
  { id: 'previous-year', label: 'Previous Year' },
  { id: 'custom', label: 'Custom Date' },
  { id: 'all', label: 'All Dates' },
];

const PAGE_SIZES = [10, 25, 50, 100];

/*
 * This function is used to define the iso type.
*/
const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/*
 * This function is used to define the resolveDates type.
*/
const resolveDates = (range: DateRangeKey, from: string, to: string) => {
  const today = new Date();
  const year = today.getFullYear();
  switch (range) {
    case 'today':
      return { from: iso(today), to: iso(today) };
    case 'this-month':
      return { from: iso(new Date(year, today.getMonth(), 1)), to: iso(today) };
    case 'current-year':
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    case 'previous-year':
      return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
    case 'custom':
      return { from: from || undefined, to: to || undefined };
    default:
      return { from: undefined, to: undefined };
  }
};

/*
 * This function is used to define the txnMoney type.
*/
export const txnMoney = (value: number | string | null | undefined) =>
  value === null || value === undefined || value === ''
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the txnDate type.
*/
export const txnDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/** Maps free-form status text to a badge tone. */
export const txnStatus = (status: string | null | undefined): TxnStatus => {
  const label = String(status ?? '').trim() || 'Active';
  const mapped = statusClass(label);
  if (mapped === 'is-active') return { label, tone: 'active' };
  if (mapped === 'is-inactive') return { label, tone: 'inactive' };
  if (mapped === 'is-pending') return { label, tone: 'pending' };
  if (mapped === 'is-draft') return { label, tone: 'draft' };
  if (mapped === 'is-info') return { label, tone: 'info' };
  return { label, tone: 'default' };
};

/*
 * This function is used to define the Props type.
*/
type Props<T> = {
  icon: ReactNode;
  title: string;
  entityLabel: string;
  entryPath?: string;
  addLabel?: string;
  /** Branch filter is always shown; when required, nothing loads until one is chosen. */
  branchRequired?: boolean;
  showGroupFilter?: boolean;
  showDateRange?: boolean;
  defaultDateRange?: DateRangeKey;
  filters?: TxnFilter[];
  columns: TxnColumn<T>[];
  load: (args: TxnLoadArgs) => Promise<{ data: T[]; total: number }>;
  rowKey: (row: T) => string | number;
  statusOf?: (row: T) => TxnStatus;
  editPath?: (row: T) => string | null;
  actions?: TxnRowAction<T>[];
  isMuted?: (row: T) => boolean;
  footerSummary?: (rows: T[]) => ReactNode;
  /** Member-receipt list chrome: unlabeled single-row filters and action columns first. */
  classic?: boolean;
  pageClassName?: string;
};

/*
 * This function is used to define the Filters type.
*/
type Filters = {
  branchId: string;
  groupId: string;
  dateRange: DateRangeKey;
  customFrom: string;
  customTo: string;
  extra: Record<string, string>;
};

/*
 * This function is used to define the TxnListPage type.
*/
export default function TxnListPage<T>({
  icon,
  title,
  entityLabel,
  entryPath,
  addLabel,
  branchRequired = true,
  showGroupFilter = false,
  showDateRange = true,
  defaultDateRange = 'current-year',
  filters = [],
  columns,
  load,
  rowKey,
  statusOf,
  editPath,
  actions = [],
  isMuted,
  footerSummary,
  classic = false,
  pageClassName,
}: Props<T>) {
  const navigate = useNavigate();
  const location = useLocation();
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(location.pathname, entryPath);
  const showEdit = Boolean(editPath) && canEdit;
  const visibleActions = actions.filter((action) => {
    if (action.key === 'delete') return canDelete;
    if (action.key === 'cancel') return canCancel;
    return true;
  });
  const emptyFilters = useMemo<Filters>(
    () => ({
      branchId: '',
      groupId: '',
      dateRange: defaultDateRange,
      customFrom: '',
      customTo: '',
      extra: Object.fromEntries(filters.map((filter) => [filter.key, ''])),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [defaultDateRange]
  );

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ action: TxnRowAction<T>; row: T } | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname + location.search, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      showGroupFilter ? chitGroupApi.list({ page: 1, pageSize: 500 }) : Promise.resolve(null),
    ]).then(([branchResult, groupResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      if (groupResult.status === 'fulfilled' && groupResult.value) {
        setAllGroups(groupResult.value.data);
      }
      if (branchRequired && branchRows.length) {
        const first = String(branchRows[0].branchID);
        setDraft((current) => (current.branchId ? current : { ...current, branchId: first }));
        setApplied((current) => (current.branchId ? current : { ...current, branchId: first }));
      }
    });
  }, [branchRequired, showGroupFilter]);

  const draftGroups = useMemo(
    () =>
      draft.branchId
        ? allGroups.filter((group) => group.branchId === Number(draft.branchId))
        : allGroups,
    [allGroups, draft.branchId]
  );

  const loadRecords = useCallback(async () => {
    if (branchRequired && !applied.branchId) {
      setRecords([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const dates = showDateRange
        ? resolveDates(applied.dateRange, applied.customFrom, applied.customTo)
        : { from: undefined, to: undefined };
      const result = await load({
        page,
        pageSize,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        filters: applied.extra,
      });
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
  }, [page, pageSize, applied, branchRequired, showDateRange]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const applyFilters = () => {
    if (branchRequired && !draft.branchId) {
      setFilterError(`Select a branch to list ${entityLabel}s.`);
      return;
    }
    if (showDateRange && draft.dateRange === 'custom') {
      if (!draft.customFrom || !draft.customTo) {
        setFilterError('Select both From and To dates.');
        return;
      }
      if (draft.customFrom > draft.customTo) {
        setFilterError('From date cannot be after To date.');
        return;
      }
    }
    setFilterError(null);
    setPage(1);
    setApplied({
      ...draft,
      extra: Object.fromEntries(
        Object.entries(draft.extra).map(([key, value]) => [key, value.trim()])
      ),
    });
  };

  const clearFilters = () => {
    const reset = { ...emptyFilters, branchId: branchRequired ? draft.branchId : '' };
    setDraft(reset);
    setApplied(reset);
    setFilterError(null);
    setPage(1);
  };

  const runPending = async () => {
    if (!pending?.action.confirm) return;
    const { action, row } = pending;
    setBusy(true);
    try {
      await action.confirm!.run(row);
      notifySuccess(action.confirm!.success(row));
      setPending(null);
      if (records.length === 1 && page > 1) {
        setPage(page - 1);
        return;
      }
      await loadRecords();
    } catch (err: unknown) {
      notifyError(`${action.confirm!.confirmLabel} failed`, getApiMessage(err, `Unable to update ${entityLabel}.`));
    } finally {
      setBusy(false);
    }
  };

  const label = entityLabel.charAt(0).toUpperCase() + entityLabel.slice(1);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const fromRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const toRow = Math.min(safePage * pageSize, total);
  const columnCount =
    1 + columns.length + (statusOf ? 1 : 0) + (showEdit ? 1 : 0) + visibleActions.length;
  const hasFilters =
    Boolean(applied.groupId) ||
    (showDateRange && applied.dateRange !== defaultDateRange) ||
    Object.values(applied.extra).some(Boolean);

  const filterControls = (
    <>
      <label className={classic ? 'cg-filter-field' : 'rc-filter'}>
        {classic ? null : (
          <span>
            Branch {branchRequired ? <em className="req">*</em> : null}
          </span>
        )}
        <select
          aria-label="Branch"
          value={draft.branchId}
          onChange={(event) =>
            setDraft((current) => ({ ...current, branchId: event.target.value, groupId: '' }))
          }
        >
          <option value="">{branchRequired ? 'Select branch' : 'All Branches'}</option>
          {branches.map((branch) => (
            <option key={branch.branchID} value={String(branch.branchID)}>
              {branch.branchName}
            </option>
          ))}
        </select>
      </label>
      {showGroupFilter ? (
        <label className={classic ? 'cg-filter-field' : 'rc-filter'}>
          {classic ? null : <span>Chit Group</span>}
          <select
            aria-label="Chit Group"
            value={draft.groupId}
            disabled={!draft.branchId}
            onChange={(event) => setDraft((current) => ({ ...current, groupId: event.target.value }))}
          >
            <option value="">All Groups</option>
            {draftGroups.map((group) => (
              <option key={group.groupId} value={String(group.groupId)}>
                {classic ? group.groupCode : `${group.groupCode} — ${group.groupName}`}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {filters.map((filter) => {
        const value = draft.extra[filter.key] ?? '';
        const setValue = (next: string) =>
          setDraft((current) => ({ ...current, extra: { ...current.extra, [filter.key]: next } }));
        if (filter.type === 'select') {
          return (
            <label key={filter.key} className={classic ? 'cg-filter-field' : 'rc-filter'}>
              {classic ? null : <span>{filter.label}</span>}
              <select
                aria-label={filter.label}
                value={value}
                onChange={(event) => setValue(event.target.value)}
              >
                <option value="">{filter.allLabel ?? 'All'}</option>
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        const listId = filter.suggestions?.length ? `txn-${filter.key}-options` : undefined;
        return (
          <label key={filter.key} className={classic ? 'cg-filter-field' : 'rc-filter'}>
            {classic ? null : <span>{filter.label}</span>}
            <input
              aria-label={filter.label}
              value={value}
              list={listId}
              inputMode={filter.numeric ? 'numeric' : undefined}
              placeholder={filter.placeholder ?? filter.label}
              onChange={(event) =>
                setValue(filter.numeric ? event.target.value.replace(/\D/g, '') : event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyFilters();
              }}
            />
            {listId ? (
              <datalist id={listId}>
                {filter.suggestions!.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            ) : null}
          </label>
        );
      })}
      {showDateRange ? (
        <label className={classic ? 'cg-filter-field' : 'rc-filter'}>
          {classic ? null : <span>Date Range</span>}
          <select
            aria-label="Date Range"
            value={draft.dateRange}
            onChange={(event) =>
              setDraft((current) => ({ ...current, dateRange: event.target.value as DateRangeKey }))
            }
          >
            {DATE_RANGES.map((range) => (
              <option key={range.id} value={range.id}>
                {range.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {showDateRange && draft.dateRange === 'custom' ? (
        <>
          <label className={classic ? 'cg-filter-field' : 'rc-filter'}>
            {classic ? null : <span>From</span>}
            <input
              type="date"
              aria-label="From date"
              value={draft.customFrom}
              max={draft.customTo || undefined}
              onChange={(event) => setDraft((current) => ({ ...current, customFrom: event.target.value }))}
            />
          </label>
          <label className={classic ? 'cg-filter-field' : 'rc-filter'}>
            {classic ? null : <span>To</span>}
            <input
              type="date"
              aria-label="To date"
              value={draft.customTo}
              min={draft.customFrom || undefined}
              onChange={(event) => setDraft((current) => ({ ...current, customTo: event.target.value }))}
            />
          </label>
        </>
      ) : null}
    </>
  );

  return (
    <div
      className={[
        classic
          ? 'cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--legal cg-list-page--receipt'
          : 'cg-list-page',
        pageClassName,
      ]
        .filter(Boolean)
        .join(' ')}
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
          {classic ? <div className="cg-list-filters">{filterControls}</div> : null}
          <div className="cg-list-header-right">
            {classic ? (
              <>
                <button type="button" className="cg-view-btn" onClick={applyFilters}>
                  View
                </button>
                {hasFilters ? (
                  <button type="button" className="mc-clear-btn" onClick={clearFilters}>
                    <RotateCcw size={14} />
                    Clear
                  </button>
                ) : null}
              </>
            ) : null}
            <TxnWhatsAppButton kind="list" />
            {entryPath && canAdd ? (
              <button type="button" className="cg-list-add-btn" onClick={() => navigate(entryPath)}>
                <Plus size={16} />
                {addLabel ?? `New ${label}`}
              </button>
            ) : null}
          </div>
        </header>

        {classic ? null : (
        <div className="rc-filter-bar">
          {filterControls}
          <div className="rc-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
              View
            </button>
            {hasFilters ? (
              <button type="button" className="mc-clear-btn" onClick={clearFilters}>
                <RotateCcw size={14} />
                Clear
              </button>
            ) : null}
          </div>
        </div>
        )}

        {filterError ? (
          <div className="alert alert-danger py-2 px-3 mx-3 mt-2 mb-0 small">{filterError}</div>
        ) : null}
        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        <div className="cg-table-wrap lv-table-wrap">
          <table className={`cg-table enr-table lv-table${classic ? ' cg-table--legacy' : ''}`}>
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                {classic && showEdit ? <th className="is-center">Edit</th> : null}
                {classic
                  ? visibleActions.map((action) => (
                      <th key={action.key} className="is-center">
                        {action.header}
                      </th>
                    ))
                  : null}
                {columns.map((column) => (
                  <th key={column.header} className={column.className}>
                    {column.header}
                  </th>
                ))}
                {statusOf ? <th>Status</th> : null}
                {!classic && showEdit ? <th className="is-center">Edit</th> : null}
                {!classic
                  ? visibleActions.map((action) => (
                      <th key={action.key} className="is-center">
                        {action.header}
                      </th>
                    ))
                  : null}
              </tr>
            </thead>
            <tbody>
              {branchRequired && !applied.branchId ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    Select a branch and click View to load {entityLabel}s.
                  </td>
                </tr>
              ) : loading ? (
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
                  const status = statusOf?.(row);
                  const muted = isMuted ? isMuted(row) : status?.tone === 'inactive';
                  const edit = editPath?.(row) ?? null;
                  return (
                    <tr key={rowKey(row)} className={muted ? 'rc-row-cancelled' : undefined}>
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      {classic && showEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title={edit ? 'Edit' : 'This record cannot be edited'}
                            disabled={!edit || busy}
                            onClick={() => edit && navigate(edit)}
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      ) : null}
                      {classic
                        ? visibleActions.map((action) => {
                            const disabled = busy || (action.disabled?.(row) ?? false);
                            return (
                              <td key={action.key} className="is-center">
                                <button
                                  type="button"
                                  className={`cg-action-btn is-${action.tone ?? 'view'}`}
                                  title={typeof action.title === 'function' ? action.title(row) : action.title}
                                  disabled={disabled}
                                  onClick={() =>
                                    action.confirm ? setPending({ action, row }) : action.onClick?.(row)
                                  }
                                >
                                  {action.icon}
                                </button>
                              </td>
                            );
                          })
                        : null}
                      {columns.map((column) => (
                        <td key={column.header} className={column.className}>
                          {column.render(row)}
                        </td>
                      ))}
                      {status ? (
                        <td>
                          <span className={`enr-status is-${status.tone}`}>{status.label}</span>
                        </td>
                      ) : null}
                      {!classic && showEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title={edit ? 'Edit' : 'This record cannot be edited'}
                            disabled={!edit || busy}
                            onClick={() => edit && navigate(edit)}
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      ) : null}
                      {!classic
                        ? visibleActions.map((action) => {
                            const disabled = busy || (action.disabled?.(row) ?? false);
                            return (
                              <td key={action.key} className="is-center">
                                <button
                                  type="button"
                                  className={`cg-action-btn is-${action.tone ?? 'view'}`}
                                  title={typeof action.title === 'function' ? action.title(row) : action.title}
                                  disabled={disabled}
                                  onClick={() =>
                                    action.confirm ? setPending({ action, row }) : action.onClick?.(row)
                                  }
                                >
                                  {action.icon}
                                </button>
                              </td>
                            );
                          })
                        : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {fromRow}-{toRow} of {total}
            {records.length && footerSummary ? <> · {footerSummary(records)}</> : null}
          </div>
          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                aria-label="Rows per page"
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div className="cg-pager">
              <button type="button" className="cg-pager-btn" disabled={safePage <= 1 || loading} onClick={() => setPage(1)} title="First page">
                <ChevronFirst size={15} />
              </button>
              <button type="button" className="cg-pager-btn" disabled={safePage <= 1 || loading} onClick={() => setPage(safePage - 1)} title="Previous page">
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button type="button" className="cg-pager-btn" disabled={safePage >= totalPages || loading} onClick={() => setPage(safePage + 1)} title="Next page">
                <ChevronRight size={15} />
              </button>
              <button type="button" className="cg-pager-btn" disabled={safePage >= totalPages || loading} onClick={() => setPage(totalPages)} title="Last page">
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.action.confirm?.title ?? ''}
        message={pending ? pending.action.confirm?.message(pending.row) ?? '' : ''}
        confirmLabel={pending?.action.confirm?.confirmLabel ?? 'Confirm'}
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void runPending()}
      />
    </div>
  );
}
