import { Ban, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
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
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

type Props = {
  receiptType?: ReceiptType;
};

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function MemberReceiptListPage({ receiptType = 'Member' }: Props) {
  const isDaily = receiptType === 'Daily';
  const isWeekly = receiptType === 'Weekly';
  const isAdvance = receiptType === 'Advance';
  const isDailyAdj = receiptType === 'DailyAdj';
  const isSelfChit = receiptType === 'SelfChit';
  const isSimpleList = isDaily || isWeekly || isAdvance;
  const LIST_PATH = isSelfChit
    ? '/transactions/members/self-chit-receipt-entry-list'
    : isAdvance
      ? '/transactions/members/advance-receipt-entry-list'
      : isWeekly
        ? '/transactions/members/weekly-receipt-entry-list'
        : isDailyAdj
          ? '/transactions/members/daily-adj-receipt-entry-list'
          : isDaily
            ? '/transactions/members/daily-receipt-entry-list'
            : '/transactions/members/member-receipt-entry-list';
  const ENTRY_PATH = isSelfChit
    ? '/transactions/members/self-chit-receipt-entry'
    : isAdvance
      ? '/transactions/members/advance-receipt-entry'
      : isWeekly
        ? '/transactions/members/weekly-receipt-entry'
        : isDailyAdj
          ? '/transactions/members/daily-adj-receipt-entry'
          : isDaily
            ? '/transactions/members/daily-receipt-entry'
            : '/transactions/members/member-receipt-entry';

  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);
  const modes = isSelfChit
    ? SELF_CHIT_MODES
    : isAdvance
      ? ADVANCE_MODES
      : isWeekly
        ? WEEKLY_MODES
        : isDailyAdj
          ? DAILY_ADJ_MODES
          : isDaily
            ? DAILY_MODES
            : MEMBER_MODES;
  const showAdvancedFilters = !isSimpleList;
  const showChitGroupFilter = !isAdvance;
  const showEditAction = !isSimpleList;
  const showPrintAction = !isSimpleList;
  const requireBranch = !isAdvance;

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<MemberReceiptRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterChitGroupId, setFilterChitGroupId] = useState('');
  const [filterMode, setFilterMode] = useState('All');
  const [dateRange, setDateRange] = useState(isSimpleList ? 'current-year' : 'previous-year');
  const [receiptSeries, setReceiptSeries] = useState('');
  const [receiptFrom, setReceiptFrom] = useState('');
  const [receiptTo, setReceiptTo] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    chitGroupId: '',
    mode: 'All',
    dateRange: isSimpleList ? 'current-year' : 'previous-year',
    receiptSeries: '',
    receiptFrom: '',
    receiptTo: '',
  });

  const pageTitle = isSelfChit
    ? 'Self Chit Receipts Entry List'
    : isAdvance
      ? 'Advance Receipts List'
      : isWeekly
        ? 'Weekly Receipts Entry List'
        : isDailyAdj
          ? 'Daily Adj Receipts Entry List'
          : isDaily
            ? 'Daily Receipts Entry List'
            : 'Members Receipts Entry List';
  const listHeading = isSelfChit
    ? 'New Receipts List'
    : isAdvance
      ? 'Advance Receipts List'
      : isWeekly
        ? 'Weekly Receipts List'
        : isDailyAdj
          ? 'New Daily Adjustment Receipts List'
          : isDaily
            ? 'Daily Receipts List'
            : 'New Receipts List';

  const filterGroups = useMemo(
    () =>
      filterBranchId
        ? allGroups.filter((group) => group.branchId === Number(filterBranchId))
        : allGroups,
    [allGroups, filterBranchId]
  );

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'previous-year' || range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (requireBranch && !applied.branchId) {
      setRecords([]);
      setTotal(0);
      setSelectedId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await memberReceiptApi.list({
        page,
        pageSize,
        receiptType,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        mode: applied.mode !== 'All' ? applied.mode : undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        receiptSeries: applied.receiptSeries || undefined,
        receiptFrom: applied.receiptFrom || undefined,
        receiptTo: applied.receiptTo || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load receipts.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied, receiptType, requireBranch]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.receiptId === selectedId) ?? null;

  const applyFilters = () => {
    if (requireBranch && !filterBranchId) {
      setError('Select a branch to list receipts.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      chitGroupId: filterChitGroupId,
      mode: filterMode,
      dateRange,
      receiptSeries: receiptSeries.trim(),
      receiptFrom: receiptFrom.trim(),
      receiptTo: receiptTo.trim(),
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    const defaultRange = isSimpleList ? 'current-year' : 'previous-year';
    setFilterBranchId('');
    setFilterChitGroupId('');
    setFilterMode('All');
    setDateRange(defaultRange);
    setReceiptSeries('');
    setReceiptFrom('');
    setReceiptTo('');
    setPage(1);
    setApplied({
      branchId: '',
      chitGroupId: '',
      mode: 'All',
      dateRange: defaultRange,
      receiptSeries: '',
      receiptFrom: '',
      receiptTo: '',
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${ENTRY_PATH}/${selected.receiptId}/edit`);
  };

  const handleCancel = async () => {
    if (!selected) return;
    if (selected.status === 'Cancelled') {
      setError('Receipt is already cancelled.');
      return;
    }
    if (!window.confirm(`Cancel receipt ${selected.receiptNumber}?`)) return;
    setBusy(true);
    try {
      await memberReceiptApi.cancel(selected.receiptId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to cancel receipt.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm(`Soft-delete (cancel) receipt ${selected.receiptNumber}?`)) return;
    setBusy(true);
    try {
      await memberReceiptApi.remove(selected.receiptId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete receipt.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    if (!selected) return;
    const html = `<!doctype html><html><head><title>Receipt ${selected.receiptNumber}</title>
      <style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #ddd}</style>
      </head><body>
      <h1>${isSelfChit ? 'Self Chit' : isAdvance ? 'Advance' : isWeekly ? 'Weekly' : isDailyAdj ? 'Daily Adj' : isDaily ? 'Daily' : 'Member'} Receipt</h1>
      <table>
        <tr><td>Receipt No</td><td>${selected.receiptNumber}</td></tr>
        <tr><td>Date</td><td>${formatDate(selected.receiptDate)}</td></tr>
        <tr><td>Subscriber</td><td>${selected.subscriberName}</td></tr>
        <tr><td>Group / Ticket</td><td>${selected.groupCode || selected.chitGroupName || '—'} / ${selected.ticketNumber || '—'}</td></tr>
        <tr><td>Mode</td><td>${selected.mode || selected.paymentMode || '—'}</td></tr>
        <tr><td>Amount</td><td>${money(selected.receiptAmount)}</td></tr>
        <tr><td>Collection Agent</td><td>${selected.collectionAgentName || '—'}</td></tr>
        <tr><td>Status</td><td>${selected.status}</td></tr>
      </table>
      <script>window.onload=()=>window.print()</script>
      </body></html>`;
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) return;
    win.document.write(html);
    win.document.close();
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title={pageTitle}
        description={`Transactions → Members → ${pageTitle}`}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">{listHeading}</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-sm-6 col-md-2">
            <label className="form-label small mb-1">
              {requireBranch ? <span className="text-danger">*</span> : null} Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterChitGroupId('');
              }}
            >
              <option value="">{isAdvance ? 'All Branches' : 'Select branch'}</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          {showChitGroupFilter ? (
            <div className="col-12 col-sm-6 col-md-2">
              <label className="form-label small mb-1">Chit Group</label>
              <select
                className="form-select"
                value={filterChitGroupId}
                onChange={(event) => setFilterChitGroupId(event.target.value)}
                disabled={!filterBranchId}
              >
                <option value="">All Groups</option>
                {filterGroups.map((group) => (
                  <option key={group.groupId} value={String(group.groupId)}>
                    {group.groupCode} — {group.groupName}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {showAdvancedFilters ? (
            <div className="col-6 col-md-2">
              <label className="form-label small mb-1">Mode</label>
              <select
                className="form-select"
                value={filterMode}
                onChange={(event) => setFilterMode(event.target.value)}
              >
                <option value="All">All</option>
                {modes.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="current-year">Current Year</option>
              <option value="previous-year">Previous Year</option>
              <option value="all">All</option>
            </select>
          </div>
          {showAdvancedFilters ? (
            <>
              <div className="col-6 col-md-1">
                <label className="form-label small mb-1">Rect. Series</label>
                <input
                  className="form-control"
                  value={receiptSeries}
                  onChange={(event) => setReceiptSeries(event.target.value)}
                />
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label small mb-1">Rect. Nos</label>
                <div className="d-flex align-items-center gap-1">
                  <input
                    className="form-control"
                    placeholder="From"
                    value={receiptFrom}
                    onChange={(event) => setReceiptFrom(event.target.value)}
                  />
                  <span className="small text-muted">TO</span>
                  <input
                    className="form-control"
                    placeholder="To"
                    value={receiptTo}
                    onChange={(event) => setReceiptTo(event.target.value)}
                  />
                </div>
              </div>
            </>
          ) : null}
          <div className="col-6 col-md-1">
            <label className="form-label small mb-1">Page Size</label>
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={applyFilters}>
              View
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>Subscriber</th>
                {!isAdvance ? <th>Group</th> : null}
                {!isAdvance ? <th>Ticket</th> : null}
                <th>Rec.No.</th>
                <th>Mode</th>
                <th>Date</th>
                <th className="text-end">Amount</th>
                {!isAdvance ? <th>Collection Agent</th> : null}
              </tr>
            </thead>
            <tbody>
              {requireBranch && !applied.branchId ? (
                <tr>
                  <td colSpan={isAdvance ? 6 : 9} className="text-center text-muted py-4">
                    Select a branch and click View to load receipts.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={isAdvance ? 6 : 9} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={isAdvance ? 6 : 9} className="text-center text-muted py-4">
                    {isAdvance && !applied.branchId
                      ? 'Click View to load advance receipts.'
                      : 'No receipts found for the selected filters.'}
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.receiptId}
                    className={selectedId === row.receiptId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.receiptId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-receipt"
                        checked={selectedId === row.receiptId}
                        onChange={() => setSelectedId(row.receiptId)}
                        aria-label={`Select ${row.receiptNumber}`}
                      />
                    </td>
                    <td>
                      {row.subscriberName}
                      {row.status === 'Cancelled' ? (
                        <span className="badge text-bg-secondary ms-2">Cancelled</span>
                      ) : null}
                    </td>
                    {!isAdvance ? <td>{row.groupCode || row.chitGroupName || '—'}</td> : null}
                    {!isAdvance ? <td>{row.ticketNumber || '—'}</td> : null}
                    <td>{row.receiptNumber}</td>
                    <td>{row.mode || row.paymentMode || '—'}</td>
                    <td>{formatDate(row.receiptDate)}</td>
                    <td className="text-end">{money(row.receiptAmount)}</td>
                    {!isAdvance ? <td>{row.collectionAgentName || '—'}</td> : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              onClick={openCreate}
            >
              <Plus size={15} />
              New
            </button>
            {showEditAction ? (
              <button
                type="button"
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                disabled={!selected}
                onClick={openEdit}
              >
                <Pencil size={15} />
                Edit
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected?.status === 'Cancelled'}
              onClick={() => void handleCancel()}
            >
              <Ban size={15} />
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy}
              onClick={() => void handleDelete()}
            >
              <Trash2 size={15} />
              Delete
            </button>
            {showPrintAction ? (
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                disabled={!selected}
                onClick={handlePrint}
              >
                <Printer size={15} />
                Print
              </button>
            ) : null}
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              Prev
            </button>
            <span className="small text-muted">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
