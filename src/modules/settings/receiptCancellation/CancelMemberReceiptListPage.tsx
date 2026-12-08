import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  receiptCancellationApi,
  type ReceiptCancellationRecord,
} from '../../../services/receiptCancellationService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const LIST_PATH = '/settings/receipt-cancellation';
const ENTRY_PATH = '/settings/receipt-cancellation/add';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export default function CancelMemberReceiptListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<ReceiptCancellationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupCode, setFilterGroupCode] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [receiptSeries, setReceiptSeries] = useState('');
  const [receiptNoFrom, setReceiptNoFrom] = useState('');
  const [receiptNoTo, setReceiptNoTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    groupCode: '',
    mode: '',
    dateRange: 'current-year',
    receiptSeries: '',
    receiptNoFrom: '',
    receiptNoTo: '',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'previous-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  useEffect(() => {
    void (async () => {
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
    })();
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
      setRecords([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await receiptCancellationApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        groupCode: applied.groupCode || undefined,
        mode: applied.mode || undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
        receiptSeries: applied.receiptSeries || undefined,
        receiptNoFrom: applied.receiptNoFrom || undefined,
        receiptNoTo: applied.receiptNoTo || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load cancelled receipts.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const groupsForBranch = filterBranchId
    ? groups.filter((group) => group.branchId === Number(filterBranchId))
    : groups;

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Cancel Member Receipts List"
        description="Utilities → Cancel Member Receipts Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <h3 className="h6 mb-3 text-uppercase fw-bold">New Receipts List</h3>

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
                setFilterGroupCode('');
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
              value={filterGroupCode}
              onChange={(event) => setFilterGroupCode(event.target.value)}
            >
              <option value="">All Groups</option>
              {groupsForBranch.map((group) => (
                <option key={group.groupId} value={group.groupCode || group.groupName}>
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
              {['Cash', 'Cheque', 'DD', 'RTGS/NEFT', 'Transfer'].map((mode) => (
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
              <option value="current-year">Current Year</option>
              <option value="previous-year">Previous Year</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="col-4 col-md-1">
            <label className="form-label small mb-1">Rect. Series</label>
            <input
              className="form-control"
              value={receiptSeries}
              onChange={(event) => setReceiptSeries(event.target.value)}
            />
          </div>
          <div className="col-4 col-md-1">
            <label className="form-label small mb-1">Rect. Nos</label>
            <input
              className="form-control"
              value={receiptNoFrom}
              onChange={(event) => setReceiptNoFrom(event.target.value)}
              placeholder="From"
            />
          </div>
          <div className="col-4 col-md-1">
            <label className="form-label small mb-1">To</label>
            <input
              className="form-control"
              value={receiptNoTo}
              onChange={(event) => setReceiptNoTo(event.target.value)}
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
            <button
              type="button"
              className="btn btn-success"
              onClick={() => {
                if (!filterBranchId) {
                  setError('Select a branch to view results.');
                  return;
                }
                setError(null);
                setPage(1);
                setApplied({
                  branchId: filterBranchId,
                  groupCode: filterGroupCode,
                  mode: filterMode,
                  dateRange,
                  receiptSeries,
                  receiptNoFrom,
                  receiptNoTo,
                });
              }}
            >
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

        {!applied.branchId ? (
          <div className="text-muted py-3">Select a branch and click View.</div>
        ) : loading ? (
          <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
        ) : records.length === 0 ? (
          <div className="text-danger fw-semibold py-3">Sorry there are no Results</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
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
                {records.map((row) => (
                  <tr key={row.cancellationId}>
                    <td>{row.subscriberName || '—'}</td>
                    <td>{(row as ReceiptCancellationRecord & { groupCode?: string }).groupCode || '—'}</td>
                    <td>{(row as ReceiptCancellationRecord & { ticketNumber?: string }).ticketNumber || '—'}</td>
                    <td>
                      {[
                        (row as ReceiptCancellationRecord & { receiptSeries?: string }).receiptSeries,
                        row.receiptNumber,
                      ]
                        .filter(Boolean)
                        .join(' / ') || '—'}
                    </td>
                    <td>{(row as ReceiptCancellationRecord & { mode?: string }).mode || '—'}</td>
                    <td>{formatDate(row.receiptDate || row.cancellationDate)}</td>
                    <td className="text-end">
                      {money((row as ReceiptCancellationRecord & { receiptAmount?: number }).receiptAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <button
            type="button"
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            onClick={() => navigate(ENTRY_PATH)}
          >
            <Plus size={15} />
            New
          </button>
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
              {page} / {totalPages} · Total: {total}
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
