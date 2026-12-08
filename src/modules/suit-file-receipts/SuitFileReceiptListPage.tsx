import { Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  SUIT_FILE_RECEIPT_MODES,
  suitFileReceiptApi,
  type SuitFileReceiptRecord,
} from '../../services/suitFileReceiptService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/transactions/suite-file/suite-filed-receipt-entry-list';
const ENTRY_PATH = '/transactions/suite-file/suite-filed-receipt-entry';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const todayIso = () => new Date().toISOString().slice(0, 10);

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function SuitFileReceiptListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<SuitFileReceiptRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [dateRange, setDateRange] = useState('today');
  const [receiptSeries, setReceiptSeries] = useState('');
  const [receiptNoFrom, setReceiptNoFrom] = useState('');
  const [receiptNoTo, setReceiptNoTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    mode: '',
    dateRange: 'today',
    receiptSeries: '',
    receiptNoFrom: '',
    receiptNoTo: '',
  });

  const dateParams = (range: string) => {
    if (range === 'today') {
      const day = todayIso();
      return { from: day, to: day };
    }
    if (range === 'current-year') return yearRange(0);
    if (range === 'previous-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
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
      const result = await suitFileReceiptApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        chitGroupId: applied.groupId ? Number(applied.groupId) : undefined,
        mode: applied.mode || undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        receiptSeries: applied.receiptSeries || undefined,
        receiptNoFrom: applied.receiptNoFrom || undefined,
        receiptNoTo: applied.receiptNoTo || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load suit filed receipts.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.receiptId === selectedId) ?? null;
  const groupsForBranch = filterBranchId
    ? groups.filter((group) => group.branchId === Number(filterBranchId))
    : groups;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list receipts.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      groupId: filterGroupId,
      mode: filterMode,
      dateRange,
      receiptSeries,
      receiptNoFrom,
      receiptNoTo,
    });
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Suit Filed Receipts List"
        description="Transactions → Suite Files → Suit Filed Receipts Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">New SF Receipts List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-sm-6 col-md-2">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterGroupId('');
              }}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <label className="form-label small mb-1">Chit Group</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All Groups</option>
              {groupsForBranch.map((group) => (
                <option key={group.groupId} value={String(group.groupId)}>
                  {group.groupCode || group.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Mode</label>
            <select
              className="form-select"
              value={filterMode}
              onChange={(event) => setFilterMode(event.target.value)}
            >
              <option value="">All</option>
              {SUIT_FILE_RECEIPT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="today">Today</option>
              <option value="current-year">Current Year</option>
              <option value="previous-year">Previous Year</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="col-6 col-md-1">
            <label className="form-label small mb-1">Rect. Series</label>
            <input
              className="form-control"
              value={receiptSeries}
              onChange={(event) => setReceiptSeries(event.target.value)}
            />
          </div>
          <div className="col-3 col-md-1">
            <label className="form-label small mb-1">Rect. Nos</label>
            <input
              className="form-control"
              value={receiptNoFrom}
              onChange={(event) => setReceiptNoFrom(event.target.value)}
              placeholder="From"
            />
          </div>
          <div className="col-3 col-md-1">
            <label className="form-label small mb-1">To</label>
            <input
              className="form-control"
              value={receiptNoTo}
              onChange={(event) => setReceiptNoTo(event.target.value)}
              placeholder="To"
            />
          </div>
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
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate(nav?.backTo || '/')}
            >
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }}>Edit</th>
                <th style={{ width: 44 }}>Delete</th>
                <th style={{ width: 44 }}>Print</th>
                <th>Subscriber</th>
                <th>Group</th>
                <th>Ticket</th>
                <th>Rec.No.</th>
                <th>Mode</th>
                <th>Date</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    Select a branch and click View.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    No suit filed receipts found.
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
                        name="selected-sf-receipt"
                        checked={selectedId === row.receiptId}
                        onChange={() => setSelectedId(row.receiptId)}
                        aria-label={`Select ${row.receiptNo}`}
                      />
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-sf-receipt"
                        checked={selectedId === row.receiptId}
                        onChange={() => setSelectedId(row.receiptId)}
                        aria-label={`Delete select ${row.receiptNo}`}
                      />
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-sf-receipt"
                        checked={selectedId === row.receiptId}
                        onChange={() => setSelectedId(row.receiptId)}
                        aria-label={`Print select ${row.receiptNo}`}
                      />
                    </td>
                    <td>{row.subscriberName || '—'}</td>
                    <td>{row.groupCode || '—'}</td>
                    <td>{row.ticketNumber || '—'}</td>
                    <td>
                      {[row.receiptSeries, row.receiptNo].filter(Boolean).join(' / ') || '—'}
                    </td>
                    <td>{row.mode || '—'}</td>
                    <td>{formatDate(row.receiptDate)}</td>
                    <td className="text-end">{money(row.receiptAmount)}</td>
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
              onClick={() => navigate(ENTRY_PATH)}
            >
              <Plus size={15} />
              New
            </button>
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => selected && navigate(`${ENTRY_PATH}/${selected.receiptId}/edit`)}
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy}
              onClick={() => {
                if (!selected) return;
                if (!window.confirm(`Delete receipt ${selected.receiptNo}?`)) return;
                setBusy(true);
                void suitFileReceiptApi
                  .remove(selected.receiptId)
                  .then(() => loadRecords())
                  .catch((err: unknown) =>
                    setError(getApiMessage(err, 'Unable to delete receipt.'))
                  )
                  .finally(() => setBusy(false));
              }}
            >
              <Trash2 size={15} />
              Delete
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => window.print()}
            >
              <Printer size={15} />
              Print
            </button>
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
