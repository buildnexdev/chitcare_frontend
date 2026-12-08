import {
  Ban,
  Eye,
  Layers3,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { resolveBackNavigation } from '../../utils/backNavigation';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  chitGroupApi,
  parseRemarksMeta,
  type ChitGroupListRecord,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/chit-group-management';
const ENTRY_PATH = '/masters/chit-group-management/add';

type GroupFilter = 'all' | 'running' | 'draft' | 'closed' | 'completed';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const formatDate = (value: string | null | undefined) => {
  if (!value) return '-';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB');
};

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return {
    from: `${year}-01-01`,
    to: `${year}-12-31`,
  };
};

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

const isRunning = (status: ChitGroupStatus) =>
  status === 'Active' || status === 'Pending Approval';

export default function ChitGroupPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<ChitGroupListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroups, setFilterGroups] = useState<GroupFilter>('running');
  const [filterSeries, setFilterSeries] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    groups: 'running' as GroupFilter,
    series: '',
    dateRange: 'current-year',
    search: '',
  });

  const statusForApi = (groups: GroupFilter): string | undefined => {
    if (groups === 'running') return 'Active';
    if (groups === 'draft') return 'Draft';
    if (groups === 'closed') return 'Closed';
    if (groups === 'completed') return 'Completed';
    return undefined;
  };

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dates = dateParams(applied.dateRange);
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
      setSelectedId(null);
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to load chit groups.'));
      setRecords([]);
      setTotal(0);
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
      }
    })();
  }, []);

  const enriched = useMemo(
    () =>
      records.map((record) => {
        const { meta } = parseRemarksMeta(record.remarks);
        return {
          ...record,
          series: meta.chitSeries || '-',
          blNo: meta.regNumber || '-',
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = visibleRows.find((row) => row.groupId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      groups: filterGroups,
      series: filterSeries.trim(),
      dateRange,
      search: search.trim(),
    });
  };

  const resetFilters = () => {
    setFilterBranchId('');
    setFilterGroups('running');
    setFilterSeries('');
    setDateRange('current-year');
    setSearch('');
    setPage(1);
    setApplied({
      branchId: '',
      groups: 'running',
      series: '',
      dateRange: 'current-year',
      search: '',
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: ChitGroupListRecord) =>
    navigate(`${LIST_PATH}/${record.groupId}/edit`);
  const openView = (record: ChitGroupListRecord) =>
    navigate(`${LIST_PATH}/${record.groupId}/view`);

  const handleClose = async (record: ChitGroupListRecord) => {
    if (record.groupStatus === 'Closed') return;
    if (!window.confirm(`Close chit group "${record.groupName}"?`)) return;
    try {
      await chitGroupApi.deactivate(record.groupId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to close chit group.'));
    }
  };

  const handleDelete = async (record: ChitGroupListRecord) => {
    if (isRunning(record.groupStatus) || record.hasTransactions) {
      setError('Running groups with members or transactions cannot be deleted. Close the group instead.');
      return;
    }
    if (!window.confirm(`Delete chit group "${record.groupName}"? This cannot be undone.`)) return;
    try {
      await chitGroupApi.remove(record.groupId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to delete chit group.'));
    }
  };

  const listTitle =
    applied.groups === 'running'
      ? 'Running Groups List'
      : applied.groups === 'closed'
        ? 'Closed Groups List'
        : applied.groups === 'draft'
          ? 'Draft Groups List'
          : 'Chit Group Entry List';

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Chit Group Entry List"
        description="View complete group information for a branch. Edit, close, or delete groups as permitted."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
        actions={
          <button type="button" className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={openCreate}>
            <Plus size={16} />
            New
          </button>
        }
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 d-flex align-items-center gap-2 text-uppercase fw-bold">
            <Layers3 size={16} className="text-primary" />
            {listTitle}
          </h3>
          <div className="text-muted small">
            Showing page {page} of {totalPages} · Total record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Groups</label>
            <select
              className="form-select"
              value={filterGroups}
              onChange={(event) => setFilterGroups(event.target.value as GroupFilter)}
            >
              <option value="all">All Groups</option>
              <option value="running">Running Groups</option>
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Chit Series</label>
            <input
              className="form-control"
              value={filterSeries}
              onChange={(event) => setFilterSeries(event.target.value)}
              placeholder="Series"
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="current-year">Current Year</option>
              <option value="last-year">Last Year</option>
              <option value="all">All Years</option>
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Page Size</label>
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Group / code"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={applyFilters}>
              View
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={resetFilters}>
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
                <th style={{ width: 56 }}>Close</th>
                <th style={{ width: 56 }}>Delete</th>
                <th>Group</th>
                <th className="text-center">Members</th>
                <th>Series</th>
                <th>Comm Date</th>
                <th>Term Date</th>
                <th>B.L. No.</th>
                <th>B.L. Date</th>
                <th className="text-end">Chit Amt</th>
                <th>Status</th>
                <th style={{ width: 56 }} />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    No chit groups found for the selected filters.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const running = isRunning(row.groupStatus);
                  const canDelete = !running && !row.hasTransactions;
                  return (
                    <tr
                      key={row.groupId}
                      className={selectedId === row.groupId ? 'table-primary' : undefined}
                      onClick={() => setSelectedId(row.groupId)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td onClick={(event) => event.stopPropagation()}>
                        <input
                          type="radio"
                          name="selected-group"
                          checked={selectedId === row.groupId}
                          onChange={() => setSelectedId(row.groupId)}
                          aria-label={`Select ${row.groupName}`}
                        />
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-warning"
                          title="Close group"
                          disabled={row.groupStatus === 'Closed'}
                          onClick={() => void handleClose(row)}
                        >
                          <Ban size={14} />
                        </button>
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title={
                            running
                              ? 'Running groups cannot be deleted'
                              : 'Delete group'
                          }
                          disabled={!canDelete}
                          onClick={() => void handleDelete(row)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                      <td>
                        <div className="fw-semibold">{row.groupName}</div>
                        <div className="text-muted small">{row.groupCode}</div>
                      </td>
                      <td className="text-center">{row.numberOfMembers}</td>
                      <td>{row.series}</td>
                      <td>{formatDate(row.groupStartDate)}</td>
                      <td>{formatDate(row.groupEndDate)}</td>
                      <td>{row.blNo}</td>
                      <td>{formatDate(row.blDate)}</td>
                      <td className="text-end fw-semibold">{money(row.totalChitValue)}</td>
                      <td>
                        <StatusBadge>{row.groupStatus}</StatusBadge>
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => openView(row)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={openCreate}>
              <Plus size={15} />
              New
            </button>
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => selected && openEdit(selected)}
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={!selected || selected.groupStatus === 'Closed'}
              onClick={() => selected && void handleClose(selected)}
            >
              <Ban size={15} />
              Close
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={
                !selected ||
                isRunning(selected.groupStatus) ||
                selected.hasTransactions
              }
              onClick={() => selected && void handleDelete(selected)}
            >
              <Trash2 size={15} />
              Delete
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prev
            </button>
            <span className="small text-muted">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </button>
          </div>
        </div>

        <div className="text-muted small mt-3">
          <strong>New</strong> — create a group · <strong>Edit</strong> — update selected group ·{' '}
          <strong>Close</strong> — close a running group · <strong>Delete</strong> — remove only when
          no members/transactions (running groups blocked).
        </div>
      </div>
    </div>
  );
}
