/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit group page for the chit groups.
 */
/**
 * Chit Group Page
 * @description This page displays the list of chit groups.
 * @returns {JSX.Element} The Chit Group Page component.
 */
import {
  Ban,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Layers3,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  chitGroupApi,
  parseRemarksMeta,
  type ChitGroupListRecord,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import '../../styles/chit-group-list.css';
import '../../styles/list-views.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/chit-group-management';
const ENTRY_PATH = '/masters/chit-group-management/add';

/*
 * This function is used to define the GroupFilter type.
*/
type GroupFilter = 'all' | 'running' | 'draft' | 'closed' | 'completed';

/*
 * This function is used to define the DateRangeKey type.
*/
type DateRangeKey =
  | 'today'
  | 'yesterday'
  | 'this-week'
  | 'previous-week'
  | 'this-month'
  | 'previous-month'
  | 'current-year'
  | 'last-year'
  | 'custom'
  | 'all';

/*
 * This function is used to define the ConfirmState type.
*/
type ConfirmState =
  | { type: 'close'; record: ChitGroupListRecord }
  | { type: 'delete'; record: ChitGroupListRecord }
  | null;

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : value.toLocaleString('en-IN', { maximumFractionDigits: 0 });

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) => {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB');
};

/*
 * This function is used to define the toIsoDate type.
*/
const toIsoDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/*
 * This function is used to define the startOfDay type.
*/
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/*
 * This function is used to define the startOfWeek type.
*/
const startOfWeek = (date: Date) => {
  const copy = startOfDay(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  copy.setDate(copy.getDate() + diff);
  return copy;
};

/*
 * This function is used to define the endOfWeek type.
*/
const endOfWeek = (date: Date) => {
  const start = startOfWeek(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return end;
};

/*
 * This function is used to define the resolveDateRange type.
*/
const resolveDateRange = (
  range: DateRangeKey,
  customFrom?: string,
  customTo?: string
): { from?: string; to?: string } => {
  const today = startOfDay(new Date());

  if (range === 'today') {
    const value = toIsoDate(today);
    return { from: value, to: value };
  }

  if (range === 'yesterday') {
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const value = toIsoDate(yesterday);
    return { from: value, to: value };
  }

  if (range === 'this-week') {
    return { from: toIsoDate(startOfWeek(today)), to: toIsoDate(endOfWeek(today)) };
  }

  if (range === 'previous-week') {
    const anchor = new Date(today);
    anchor.setDate(today.getDate() - 7);
    return { from: toIsoDate(startOfWeek(anchor)), to: toIsoDate(endOfWeek(anchor)) };
  }

  if (range === 'this-month') {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: toIsoDate(from), to: toIsoDate(to) };
  }

  if (range === 'previous-month') {
    const from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const to = new Date(today.getFullYear(), today.getMonth(), 0);
    return { from: toIsoDate(from), to: toIsoDate(to) };
  }

  if (range === 'current-year') {
    return {
      from: `${today.getFullYear()}-01-01`,
      to: `${today.getFullYear()}-12-31`,
    };
  }

  if (range === 'last-year') {
    const year = today.getFullYear() - 1;
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }

  if (range === 'custom') {
    return {
      from: customFrom || undefined,
      to: customTo || undefined,
    };
  }

  return { from: undefined, to: undefined };
};

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the isRunning type.
*/
const isRunning = (status: ChitGroupStatus) =>
  status === 'running' || status === 'Active' || status === 'Pending Approval';

/*
 * This function is used to define the ChitGroupPage type.
*/
export default function ChitGroupPage() {
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(LIST_PATH, ENTRY_PATH);
  const navigate = useNavigate();

  const [records, setRecords] = useState<ChitGroupListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroups, setFilterGroups] = useState<GroupFilter>('all');
  const [filterSeries, setFilterSeries] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeKey>('this-month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    groups: 'all' as GroupFilter,
    series: '',
    dateRange: 'this-month' as DateRangeKey,
    customFrom: '',
    customTo: '',
    search: '',
  });

  const statusForApi = (groups: GroupFilter): string | undefined => {
    if (groups === 'running') return 'running';
    if (groups === 'draft') return 'Draft';
    if (groups === 'closed') return 'Closed';
    if (groups === 'completed') return 'Completed';
    return undefined;
  };

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const dates = resolveDateRange(applied.dateRange, applied.customFrom, applied.customTo);
      const result = await chitGroupApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupStatus: statusForApi(applied.groups),
        startDateFrom: dates.from,
        startDateTo: dates.to,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', apiErrorMessage(err, 'Unable to load chit groups.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        setBranches(result.data);
      } catch {
        setBranches([]);
        notifyWarning('Branches', 'Unable to load branch filter options.');
      }
    })();
  }, []);

  const enriched = useMemo(
    () =>
      records.map((record) => {
        const { meta } = parseRemarksMeta(record.remarks);
        return {
          ...record,
          series: meta.chitSeries || '—',
          blNo: meta.regNumber || '—',
          blDate: meta.regDate || '',
        };
      }),
    [records]
  );

  const visibleRows = useMemo(() => {
    const series = applied.series.trim().toLowerCase();
    if (!series) return enriched;
    return enriched.filter((row) => row.series.toLowerCase().includes(series));
  }, [enriched, applied.series]);

  const tableColSpan =
    10 + (canEdit ? 1 : 0) + (canCancel ? 1 : 0) + (canDelete ? 1 : 0);
  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const listTitle =
    applied.groups === 'running'
      ? 'Running Groups List'
      : applied.groups === 'closed'
        ? 'Closed Groups List'
        : applied.groups === 'draft'
          ? 'Draft Groups List'
          : applied.groups === 'completed'
            ? 'Completed Groups List'
            : 'Chit Group Entry List';

  const applyFilters = () => {
    if (filterSeries.trim().length > 40) {
      notifyWarning('Validation', 'Chit series filter must be 40 characters or less.');
      return;
    }
    if (search.trim().length > 80) {
      notifyWarning('Validation', 'Search text must be 80 characters or less.');
      return;
    }
    if (dateRange === 'custom') {
      if (!customFrom || !customTo) {
        notifyWarning('Validation', 'Select both From and To dates for a custom range.');
        return;
      }
      if (customFrom > customTo) {
        notifyWarning('Validation', 'From date cannot be after To date.');
        return;
      }
    }
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      groups: filterGroups,
      series: filterSeries.trim(),
      dateRange,
      customFrom,
      customTo,
      search: search.trim(),
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: ChitGroupListRecord) =>
    navigate(`${LIST_PATH}/${record.groupId}/edit`);

  const requestClose = (record: ChitGroupListRecord) => {
    if (record.groupStatus === 'Closed') {
      notifyWarning('Already closed', `"${record.groupName}" is already closed.`);
      return;
    }
    setConfirm({ type: 'close', record });
  };

  const requestDelete = (record: ChitGroupListRecord) => {
    if (isRunning(record.groupStatus) || record.hasTransactions) {
      notifyWarning(
        'Delete blocked',
        'Running groups with members or transactions cannot be deleted. Close the group instead.'
      );
      return;
    }
    setConfirm({ type: 'delete', record });
  };

  const runConfirm = async () => {
    if (!confirm) return;
    setActionBusy(true);
    try {
      if (confirm.type === 'close') {
        await chitGroupApi.deactivate(confirm.record.groupId);
        notifySuccess('Group closed', `"${confirm.record.groupName}" was closed successfully.`);
      } else {
        await chitGroupApi.remove(confirm.record.groupId);
        notifySuccess('Group deleted', `"${confirm.record.groupName}" was deleted successfully.`);
      }
      setConfirm(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        confirm.type === 'close' ? 'Close failed' : 'Delete failed',
        apiErrorMessage(
          err,
          confirm.type === 'close' ? 'Unable to close chit group.' : 'Unable to delete chit group.'
        )
      );
    } finally {
      setActionBusy(false);
    }
  };

  const toggleWebsite = async (record: ChitGroupListRecord) => {
    const next = !record.showOnWebsite;
    try {
      await chitGroupApi.setWebsiteVisibility(record.groupId, next);
      setRecords((prev) =>
        prev.map((item) => (item.groupId === record.groupId ? { ...item, showOnWebsite: next } : item))
      );
      notifySuccess(
        'Website',
        next ? `"${record.groupName}" will show on the website.` : `"${record.groupName}" is hidden from the website.`
      );
    } catch (err: unknown) {
      notifyError('Website', apiErrorMessage(err, 'Unable to update website visibility.'));
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Layers3 size={18} />
            </span>
            <h2 className="cg-list-title">{listTitle}</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>Branch</span>
              <select
                value={filterBranchId}
                onChange={(event) => setFilterBranchId(event.target.value)}
              >
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={branch.branchID}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </label>

            <label className="cg-filter-field">
              <span>Groups</span>
              <select
                value={filterGroups}
                onChange={(event) => setFilterGroups(event.target.value as GroupFilter)}
              >
                <option value="all">All Groups</option>
                <option value="running">Running Groups</option>
                <option value="draft">Draft</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
            </label>

            <label className="cg-filter-field">
              <span>Chit Series</span>
              <input
                value={filterSeries}
                onChange={(event) => setFilterSeries(event.target.value)}
                placeholder="Series"
                maxLength={40}
              />
            </label>

            <label className="cg-filter-field">
              <span>Date Range</span>
              <select
                value={dateRange}
                onChange={(event) => setDateRange(event.target.value as DateRangeKey)}
              >
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="this-week">This Week</option>
                <option value="previous-week">Previous Week</option>
                <option value="this-month">This Month</option>
                <option value="previous-month">Previous Month</option>
                <option value="current-year">Current Year</option>
                <option value="last-year">Last Year</option>
                <option value="custom">Custom Date Range</option>
                <option value="all">All Years</option>
              </select>
            </label>

            {dateRange === 'custom' ? (
              <>
                <label className="cg-filter-field">
                  <span>From Date</span>
                  <input
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(event) => setCustomFrom(event.target.value)}
                  />
                </label>
                <label className="cg-filter-field">
                  <span>To Date</span>
                  <input
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(event) => setCustomTo(event.target.value)}
                  />
                </label>
              </>
            ) : null}

            <div className="cg-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
                View
              </button>
            </div>
          </div>
          <div className="cg-list-header-right">
            <div className={`cg-list-search${searchOpen ? ' is-open' : ''}`}>
              <button
                type="button"
                className="cg-list-icon-btn"
                title="Search"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                <Search size={16} />
              </button>
              {searchOpen ? (
                <input
                  className="cg-list-search-input"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Group name / code"
                  aria-label="Search chit groups"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={openCreate}>
              <Plus size={16} />
              Add Chit Group
            </button>
            ) : null}
          </div>
        </header>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Close</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Group</th>
                <th className="is-center">Website</th>
                <th className="is-center">Members</th>
                <th>Series</th>
                <th>Comm Date</th>
                <th>Term Date</th>
                <th>B.L.No.</th>
                <th>B.L. Date</th>
                <th className="is-end">Chit_Amt</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={tableColSpan} className="cg-table-state">
                    <LoadingSpinner label="Loading chit groups…" size="sm" />
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={tableColSpan} className="cg-table-state">
                    No chit groups found for the selected filters.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, index) => (
                  <tr key={row.groupId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${row.groupName}`}
                        onClick={() => openEdit(row)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canCancel ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-close"
                        title="Close"
                        aria-label={`Close ${row.groupName}`}
                        disabled={row.groupStatus === 'Closed'}
                        onClick={() => requestClose(row)}
                      >
                        <Ban size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canDelete ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-delete"
                        title="Delete"
                        aria-label={`Delete ${row.groupName}`}
                        onClick={() => requestDelete(row)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <span className="cg-group-name">{row.groupName}</span>
                    </td>
                    <td className="is-center">
                      <button
                        type="button"
                        className={`cg-web-switch${row.showOnWebsite ? ' is-on' : ''}`}
                        role="switch"
                        aria-checked={Boolean(row.showOnWebsite)}
                        title={row.showOnWebsite ? 'Hide from website' : 'Show on website'}
                        aria-label={`Show ${row.groupName} on website`}
                        onClick={() => void toggleWebsite(row)}
                      >
                        <span>{row.showOnWebsite ? 'On' : 'Off'}</span>
                        <span className="cg-web-switch-label">Show on website</span>
                      </button>
                    </td>
                    <td className="is-center">
                      {row.enrolledMembers}/{row.numberOfMembers}
                    </td>
                    <td>{row.series}</td>
                    <td>{formatDate(row.groupStartDate)}</td>
                    <td>{formatDate(row.groupEndDate)}</td>
                    <td>{row.blNo}</td>
                    <td>{formatDate(row.blDate)}</td>
                    <td className="is-end cg-amount">{money(row.totalChitValue)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing Page {safePage} of {totalPages} Pages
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
                {[10, 25, 50, 100].map((size) => (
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
        open={Boolean(confirm)}
        title={confirm?.type === 'delete' ? 'Delete chit group' : 'Close chit group'}
        message={
          confirm
            ? confirm.type === 'delete'
              ? `Delete "${confirm.record.groupName}"? This cannot be undone.`
              : `Close "${confirm.record.groupName}"? The group will be marked as closed.`
            : ''
        }
        confirmLabel={confirm?.type === 'delete' ? 'Delete' : 'Close'}
        danger={confirm?.type === 'delete'}
        busy={actionBusy}
        onCancel={() => {
          if (!actionBusy) setConfirm(null);
        }}
        onConfirm={() => {
          void runConfirm();
        }}
      />
    </div>
  );
}
