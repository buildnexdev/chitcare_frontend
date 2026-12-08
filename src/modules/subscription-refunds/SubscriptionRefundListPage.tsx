import { Pencil, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  subscriptionRefundApi,
  type SubscriptionRefundRecord,
} from '../../services/subscriptionRefundService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/transactions/members/subscription-refund-entry-list';
const ENTRY_PATH = '/transactions/members/subscription-refund-entry';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const cancelType = (row: SubscriptionRefundRecord) =>
  row.status === 'Cancelled' ? 'Cancelled' : 'Refund';

export default function SubscriptionRefundListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<SubscriptionRefundRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    dateRange: 'current-year',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'previous-year' || range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const groupsForBranch = useMemo(
    () =>
      filterBranchId
        ? allGroups.filter((group) => group.branchId === Number(filterBranchId))
        : allGroups,
    [allGroups, filterBranchId]
  );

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
      const result = await subscriptionRefundApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load subscription refunds.'));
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
  const selected = records.find((row) => row.refundId === selectedId) ?? null;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list refunds.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      groupId: filterGroupId,
      dateRange,
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterBranchId('');
    setFilterGroupId('');
    setDateRange('current-year');
    setPage(1);
    setApplied({ branchId: '', groupId: '', dateRange: 'current-year' });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${ENTRY_PATH}/${selected.refundId}/edit`);
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Subscription Removals List"
        description="Transactions → Members → Subscription Refund Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Subscription Removals List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-sm-6 col-md-3">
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
          <div className="col-12 col-sm-6 col-md-3">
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
          <div className="col-6 col-md-2">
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
                <th style={{ width: 56 }}>Edit</th>
                <th>Group</th>
                <th>Ticket</th>
                <th>Subscriber</th>
                <th>Cancel Date</th>
                <th>Cancel Type</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    Select a branch and click View to load refunds.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No refunds found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.refundId}
                    className={selectedId === row.refundId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.refundId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-refund"
                        checked={selectedId === row.refundId}
                        onChange={() => setSelectedId(row.refundId)}
                        aria-label={`Select ${row.subscriberName}`}
                      />
                    </td>
                    <td>{row.groupCode || row.groupName || '—'}</td>
                    <td>{row.ticketNumber || '—'}</td>
                    <td>{row.subscriberName}</td>
                    <td>{formatDate(row.refundDate)}</td>
                    <td>{cancelType(row)}</td>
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
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={openEdit}
            >
              <Pencil size={15} />
              Edit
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
