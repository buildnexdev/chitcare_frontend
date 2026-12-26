/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the subscription refund list page for the subscription refunds.
 */
import {
  Ban,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import TxnWhatsAppButton from '../../components/transactions/TxnWhatsAppButton';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  subscriptionRefundApi,
  type SubscriptionRefundRecord,
} from '../../services/subscriptionRefundService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/legal-list.css';
import '../../styles/receipt-list.css';
import '../../styles/member-receipt.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const ENTRY_PATH = '/transactions/members/subscription-refund-entry';
const PAGE_SIZES = [10, 25, 50, 100];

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
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  Number(value ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the Filters type.
*/
type Filters = {
  branchId: string;
  groupId: string;
  dateRange: DateRangeKey;
  customFrom: string;
  customTo: string;
};

const EMPTY_FILTERS: Filters = {
  branchId: '',
  groupId: '',
  dateRange: 'current-year',
  customFrom: '',
  customTo: '',
};

/*
 * This function is used to define the PendingAction type.
*/
type PendingAction = { kind: 'cancel' | 'delete'; row: SubscriptionRefundRecord } | null;

/*
 * This function is used to define the SubscriptionRefundListPage type.
*/
export default function SubscriptionRefundListPage() {
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions('/transactions/members/subscription-refund-entry-list', ENTRY_PATH);
  const navigate = useNavigate();
  const location = useLocation();

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<SubscriptionRefundRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [busy, setBusy] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ]).then(([branchResult, groupResult]) => {
      const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
      setBranches(branchRows);
      setAllGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
      if (branchRows.length) {
        const first = String(branchRows[0].branchID);
        setDraft((current) => (current.branchId ? current : { ...current, branchId: first }));
        setApplied((current) => (current.branchId ? current : { ...current, branchId: first }));
      }
    });
  }, []);

  const draftGroups = useMemo(
    () =>
      draft.branchId
        ? allGroups.filter((group) => group.branchId === Number(draft.branchId))
        : allGroups,
    [allGroups, draft.branchId]
  );

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
      setRecords([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const dates = resolveDates(applied.dateRange, applied.customFrom, applied.customTo);
      const result = await subscriptionRefundApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        search: appliedSearch || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load subscription refunds.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied, appliedSearch]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const setField = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const applyFilters = () => {
    if (!draft.branchId) {
      setFilterError('Select a branch to list refunds.');
      return;
    }
    if (draft.dateRange === 'custom') {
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
    setAppliedSearch(search.trim());
    setApplied(draft);
  };

  const clearFilters = () => {
    const reset = { ...EMPTY_FILTERS, branchId: draft.branchId };
    setDraft(reset);
    setApplied(reset);
    setSearch('');
    setAppliedSearch('');
    setFilterError(null);
    setPage(1);
  };

  const runPending = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.kind === 'cancel') {
        await subscriptionRefundApi.cancel(pending.row.refundId);
        notifySuccess(`Refund for ${pending.row.subscriberName} cancelled.`);
      } else {
        await subscriptionRefundApi.remove(pending.row.refundId);
        notifySuccess(`Refund for ${pending.row.subscriberName} deleted.`);
      }
      setPending(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        pending.kind === 'cancel' ? 'Cancel failed' : 'Delete failed',
        getApiMessage(err, 'Unable to update refund.')
      );
    } finally {
      setBusy(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const fromRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const toRow = Math.min(safePage * pageSize, total);
  const pageNet = records
    .filter((row) => row.status !== 'Cancelled')
    .reduce((sum, row) => sum + Number(row.netPayable || 0), 0);
  const columnCount = 12;
  const hasFilters = Boolean(applied.groupId) || applied.dateRange !== 'current-year';

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--legal cg-list-page--receipt">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Undo2 size={18} />
            </span>
            <h2 className="cg-list-title">Subscription Refunds</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <select
                aria-label="Branch"
                value={draft.branchId}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, branchId: event.target.value, groupId: '' }))
                }
              >
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={String(branch.branchID)}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <select
                aria-label="Chit Group"
                value={draft.groupId}
                disabled={!draft.branchId}
                onChange={(event) => setField('groupId', event.target.value)}
              >
                <option value="">All Groups</option>
                {draftGroups.map((group) => (
                  <option key={group.groupId} value={String(group.groupId)}>
                    {group.groupCode}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <select
                aria-label="Date Range"
                value={draft.dateRange}
                onChange={(event) => setField('dateRange', event.target.value as DateRangeKey)}
              >
                {DATE_RANGES.map((range) => (
                  <option key={range.id} value={range.id}>
                    {range.label}
                  </option>
                ))}
              </select>
            </label>
            {draft.dateRange === 'custom' ? (
              <>
                <label className="cg-filter-field">
                  <input
                    type="date"
                    aria-label="From date"
                    value={draft.customFrom}
                    max={draft.customTo || undefined}
                    onChange={(event) => setField('customFrom', event.target.value)}
                  />
                </label>
                <label className="cg-filter-field">
                  <input
                    type="date"
                    aria-label="To date"
                    value={draft.customTo}
                    min={draft.customFrom || undefined}
                    onChange={(event) => setField('customTo', event.target.value)}
                  />
                </label>
              </>
            ) : null}
          </div>
          <div className="cg-list-header-right">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
              View
            </button>
            {hasFilters || appliedSearch ? (
              <button type="button" className="mc-clear-btn" onClick={clearFilters}>
                <RotateCcw size={14} />
                Clear
              </button>
            ) : null}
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
                  placeholder="Subscriber, ticket or authorizer"
                  aria-label="Search Subscription Refunds"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <TxnWhatsAppButton kind="list" />
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={() => navigate(ENTRY_PATH)}>
              <Plus size={16} />
              New Refund
            </button>
            ) : null}
          </div>
        </header>

        {filterError ? (
          <div className="alert alert-danger py-2 px-3 mx-3 mt-2 mb-0 small">{filterError}</div>
        ) : null}
        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table enr-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Cancel</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Group</th>
                <th>Ticket</th>
                <th>Subscriber</th>
                <th>Refund Date</th>
                <th className="is-num">Subscription</th>
                <th className="is-num">Net Payable</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    Select a branch and click View to load refunds.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    <LoadingSpinner label="Loading refunds…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    No subscription refunds found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => {
                  const cancelled = row.status === 'Cancelled';
                  return (
                    <tr key={row.refundId} className={`cg-table-row${cancelled ? ' rc-row-cancelled' : ''}`}>
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      {canEdit ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title={cancelled ? 'Cancelled refunds cannot be edited' : 'Edit'}
                          disabled={cancelled}
                          onClick={() => navigate(`${ENTRY_PATH}/${row.refundId}/edit`)}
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
                          title={cancelled ? 'Already cancelled' : 'Cancel refund'}
                          disabled={cancelled || busy}
                          onClick={() => setPending({ kind: 'cancel', row })}
                        >
                          <Ban size={14} />
                        </button>
                      </td>
                      ) : null}
                      {canDelete ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-close"
                          title="Delete"
                          disabled={busy}
                          onClick={() => setPending({ kind: 'delete', row })}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td>{row.groupCode || row.groupName || '—'}</td>
                      <td className="fw-semibold">{row.ticketNumber || '—'}</td>
                      <td>{row.subscriberName}</td>
                      <td>{formatDate(row.refundDate)}</td>
                      <td className="is-num">{money(row.subscriptionAmount)}</td>
                      <td className="is-num fw-semibold">{money(row.netPayable)}</td>
                      <td>{row.makePayment ? 'Pay now' : 'Later'}</td>
                      <td>
                        <span className={`enr-status ${cancelled ? 'is-inactive' : 'is-active'}`}>
                          {cancelled ? 'Cancelled' : 'Refunded'}
                        </span>
                      </td>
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
            {records.length ? <> · Page net payable <strong>₹{money(pageNet)}</strong></> : null}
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
        title={pending?.kind === 'cancel' ? 'Cancel Refund' : 'Delete Refund'}
        message={
          pending
            ? pending.kind === 'cancel'
              ? `Cancel the subscription refund for ${pending.row.subscriberName} (ticket ${pending.row.ticketNumber || '—'})?`
              : `Delete the subscription refund for ${pending.row.subscriberName}? It will no longer be shown.`
            : ''
        }
        confirmLabel={pending?.kind === 'cancel' ? 'Cancel Refund' : 'Delete'}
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
