/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member receipt list page for the member receipts.
 */
import {
  Ban,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadSlipFromReceiptId } from '../../components/receipts/chitReceiptModel';
import TxnWhatsAppButton from '../../components/transactions/TxnWhatsAppButton';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { useListPermissions } from '../../permissions/useListPermissions';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  ADVANCE_MODES,
  DAILY_ADJ_MODES,
  DAILY_MODES,
  MEMBER_MODES,
  SELF_CHIT_MODES,
  WEEKLY_MODES,
  memberReceiptApi,
  type MemberReceiptRecord,
  type ReceiptType,
} from '../../services/memberReceiptService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/legal-list.css';
import '../../styles/receipt-list.css';
import '../../styles/member-receipt.css';

/*
 * This function is used to define the Props type.
*/
type Props = {
  receiptType?: ReceiptType;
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
const resolveDates = (range: DateRangeKey, customFrom: string, customTo: string) => {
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
      return { from: customFrom || undefined, to: customTo || undefined };
    default:
      return { from: undefined, to: undefined };
  }
};

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const CONFIG: Record<
  ReceiptType,
  { title: string; listPath: string; entryPath: string; modes: readonly string[]; printTitle: string }
> = {
  Member: {
    title: 'Member Receipts',
    listPath: '/transactions/members/member-receipt-entry-list',
    entryPath: '/transactions/members/member-receipt-entry',
    modes: MEMBER_MODES,
    printTitle: 'Member Receipt',
  },
  Daily: {
    title: 'Daily Receipts',
    listPath: '/transactions/members/daily-receipt-entry-list',
    entryPath: '/transactions/members/daily-receipt-entry',
    modes: DAILY_MODES,
    printTitle: 'Daily Receipt',
  },
  DailyAdj: {
    title: 'Daily Adj Receipts',
    listPath: '/transactions/members/daily-adj-receipt-entry-list',
    entryPath: '/transactions/members/daily-adj-receipt-entry',
    modes: DAILY_ADJ_MODES,
    printTitle: 'Daily Adj Receipt',
  },
  SelfChit: {
    title: 'Self Chit Receipts',
    listPath: '/transactions/members/self-chit-receipt-entry-list',
    entryPath: '/transactions/members/self-chit-receipt-entry',
    modes: SELF_CHIT_MODES,
    printTitle: 'Self Chit Receipt',
  },
  Weekly: {
    title: 'Weekly Receipts',
    listPath: '/transactions/members/weekly-receipt-entry-list',
    entryPath: '/transactions/members/weekly-receipt-entry',
    modes: WEEKLY_MODES,
    printTitle: 'Weekly Receipt',
  },
  Advance: {
    title: 'Advance Receipts',
    listPath: '/transactions/members/advance-receipt-entry-list',
    entryPath: '/transactions/members/advance-receipt-entry',
    modes: ADVANCE_MODES,
    printTitle: 'Advance Receipt',
  },
};

/*
 * This function is used to define the Filters type.
*/
type Filters = {
  branchId: string;
  chitGroupId: string;
  mode: string;
  dateRange: DateRangeKey;
  customFrom: string;
  customTo: string;
  receiptSeries: string;
};

/*
 * This function is used to define the PendingAction type.
*/
type PendingAction = { kind: 'cancel' | 'delete'; row: MemberReceiptRecord } | null;

/*
 * This function is used to define the MemberReceiptListPage type.
*/
export default function MemberReceiptListPage({ receiptType = 'Member' }: Props) {
  const config = CONFIG[receiptType] ?? CONFIG.Member;
  const isAdvance = receiptType === 'Advance';
  const showAdvancedFilters = true;
  const showGroup = !isAdvance;
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(config.listPath, config.entryPath);
  const showEdit = canEdit;
  const showPrint = true;
  const requireBranch = true;

  const navigate = useNavigate();
  const location = useLocation();
  const receiptModal = useChitReceiptModal();
  const emptyFilters: Filters = {
    branchId: '',
    chitGroupId: '',
    mode: '',
    dateRange: 'current-year',
    customFrom: '',
    customTo: '',
    receiptSeries: '',
  };

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<MemberReceiptRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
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
      if (requireBranch && branchRows.length) {
        const firstBranch = String(branchRows[0].branchID);
        setDraft((current) => (current.branchId ? current : { ...current, branchId: firstBranch }));
        setApplied((current) =>
          current.branchId ? current : { ...current, branchId: firstBranch }
        );
      }
    });
  }, [requireBranch]);

  const draftGroups = useMemo(
    () =>
      draft.branchId
        ? allGroups.filter((group) => group.branchId === Number(draft.branchId))
        : allGroups,
    [allGroups, draft.branchId]
  );

  const loadRecords = useCallback(async () => {
    if (requireBranch && !applied.branchId) {
      setRecords([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const dates = resolveDates(applied.dateRange, applied.customFrom, applied.customTo);
      const result = await memberReceiptApi.list({
        page,
        pageSize,
        receiptType,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        mode: applied.mode || undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        receiptSeries: applied.receiptSeries || undefined,
        search: appliedSearch || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load receipts.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied, appliedSearch, receiptType, requireBranch]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const setField = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const applyFilters = () => {
    if (requireBranch && !draft.branchId) {
      setFilterError('Select a branch to list receipts.');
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
    setApplied({
      ...draft,
      receiptSeries: draft.receiptSeries.trim(),
    });
  };

  const clearFilters = () => {
    const reset = { ...emptyFilters, branchId: requireBranch ? draft.branchId : '' };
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
        await memberReceiptApi.cancel(pending.row.receiptId);
        notifySuccess(`Receipt ${pending.row.receiptNumber} cancelled.`);
      } else {
        await memberReceiptApi.remove(pending.row.receiptId);
        notifySuccess(`Receipt ${pending.row.receiptNumber} deleted.`);
      }
      setPending(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        pending.kind === 'cancel' ? 'Cancel failed' : 'Delete failed',
        getApiMessage(err, 'Unable to update receipt.')
      );
    } finally {
      setBusy(false);
    }
  };

  const printReceipt = (row: MemberReceiptRecord) => {
    void receiptModal.showAsync(() => loadSlipFromReceiptId(row.receiptId));
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const fromRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const toRow = Math.min(safePage * pageSize, total);
  const pageAmount = records
    .filter((row) => row.status !== 'Cancelled')
    .reduce((sum, row) => sum + Number(row.receiptAmount || 0), 0);
  const columnCount = 8 + (showGroup ? 2 : 0) + (showEdit ? 1 : 0) + (showPrint ? 1 : 0) + (canCancel ? 1 : 0) + (canDelete ? 1 : 0);
  const hasFilters =
    applied.chitGroupId ||
    applied.mode ||
    applied.dateRange !== 'current-year' ||
    applied.receiptSeries;

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--legal cg-list-page--receipt">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <ReceiptText size={18} />
            </span>
            <h2 className="cg-list-title">{config.title}</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <select
                aria-label="Branch"
                value={draft.branchId}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    branchId: event.target.value,
                    chitGroupId: '',
                  }))
                }
              >
                <option value="">{requireBranch ? 'Select branch' : 'All Branches'}</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={String(branch.branchID)}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </label>
            {showGroup ? (
              <label className="cg-filter-field">
                <select
                  aria-label="Chit Group"
                  value={draft.chitGroupId}
                  disabled={!draft.branchId}
                  onChange={(event) => setField('chitGroupId', event.target.value)}
                >
                  <option value="">All Groups</option>
                  {draftGroups.map((group) => (
                    <option key={group.groupId} value={String(group.groupId)}>
                      {group.groupCode}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {showAdvancedFilters ? (
              <label className="cg-filter-field">
                <select
                  aria-label="Mode"
                  value={draft.mode}
                  onChange={(event) => setField('mode', event.target.value)}
                >
                  <option value="">All Modes</option>
                  {config.modes.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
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
            {showAdvancedFilters ? (
              <>
                <label className="cg-filter-field">
                  <input
                    aria-label="Series"
                    value={draft.receiptSeries}
                    maxLength={20}
                    placeholder="Series"
                    onChange={(event) => setField('receiptSeries', event.target.value)}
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
                  placeholder="Receipt, subscriber or ticket"
                  aria-label={`Search ${config.title}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <TxnWhatsAppButton kind="list" />
            {canAdd ? (
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(config.entryPath)}
            >
              <Plus size={16} />
              New Receipt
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
                {showEdit ? <th className="is-center">Edit</th> : null}
                {showPrint ? <th className="is-center">Print</th> : null}
                {canCancel ? <th className="is-center">Cancel</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Rec.No.</th>
                <th>Date</th>
                <th>Subscriber</th>
                {showGroup ? <th>Group</th> : null}
                {showGroup ? <th>Ticket</th> : null}
                <th>Mode</th>
                <th className="is-num">Amount</th>
                <th>Collected By</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requireBranch && !applied.branchId ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    Select a branch and click View to load receipts.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    <LoadingSpinner label="Loading receipts…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    No receipts found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => {
                  const cancelled = row.status === 'Cancelled';
                  return (
                    <tr key={row.receiptId} className={`cg-table-row${cancelled ? ' rc-row-cancelled' : ''}`}>
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      {showEdit ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-edit"
                            title={cancelled ? 'Cancelled receipts cannot be edited' : 'Edit'}
                            disabled={cancelled}
                            onClick={() => navigate(`${config.entryPath}/${row.receiptId}/edit`)}
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      ) : null}
                      {showPrint ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-view"
                            title="Print"
                            onClick={() => printReceipt(row)}
                          >
                            <Printer size={14} />
                          </button>
                        </td>
                      ) : null}
                      {canCancel ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-close"
                          title={cancelled ? 'Already cancelled' : 'Cancel receipt'}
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
                      <td className="fw-semibold">{row.receiptNumber}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{row.subscriberName}</span>
                        </div>
                      </td>
                      {showGroup ? <td>{row.groupCode || row.chitGroupName || '—'}</td> : null}
                      {showGroup ? <td>{row.ticketNumber || '—'}</td> : null}
                      <td>{row.mode || row.paymentMode || '—'}</td>
                      <td className="is-num">{money(row.receiptAmount)}</td>
                      <td>{row.collectionAgentName || '—'}</td>
                      <td>
                        <span className={`enr-status ${cancelled ? 'is-inactive' : 'is-active'}`}>
                          {row.status || 'Active'}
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
            {records.length ? <> · Page amount <strong>₹{money(pageAmount)}</strong></> : null}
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
        title={pending?.kind === 'cancel' ? 'Cancel Receipt' : 'Delete Receipt'}
        message={
          pending
            ? pending.kind === 'cancel'
              ? `Cancel receipt ${pending.row.receiptNumber} for ${pending.row.subscriberName}? The amount will be reversed.`
              : `Delete receipt ${pending.row.receiptNumber}? It will no longer be shown.`
            : ''
        }
        confirmLabel={pending?.kind === 'cancel' ? 'Cancel Receipt' : 'Delete'}
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void runPending()}
      />
      {receiptModal.modal}
    </div>
  );
}
