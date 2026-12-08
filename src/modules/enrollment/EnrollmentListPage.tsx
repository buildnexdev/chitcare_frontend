import { Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { resolveBackNavigation } from '../../utils/backNavigation';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  groupSubscriberApi,
  paymentModeFromRecord,
  type GroupSubscriberRecord,
} from '../../services/groupSubscriberService';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/members/enrolment-entry-list';
const ENTRY_PATH = '/masters/members/enrolment-entry';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

const groupRunning = (groups: ChitGroupListRecord[], groupId: number) => {
  const group = groups.find((item) => item.groupId === groupId);
  return group?.groupStatus === 'Active';
};

export default function EnrollmentListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<GroupSubscriberRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    dateRange: 'current-year',
    search: '',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'last-year') return yearRange(-1);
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
    setLoading(true);
    setError(null);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await groupSubscriberApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        enrollmentDateFrom: dates.from,
        enrollmentDateTo: dates.to,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to load enrollments.'));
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
  const selected = records.find((row) => row.groupMemberId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      groupId: filterGroupId,
      dateRange,
      search: search.trim(),
    });
  };

  const resetFilters = () => {
    setFilterBranchId('');
    setFilterGroupId('');
    setDateRange('current-year');
    setSearch('');
    setPage(1);
    setApplied({
      branchId: '',
      groupId: '',
      dateRange: 'current-year',
      search: '',
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    resetFilters();
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: GroupSubscriberRecord) =>
    navigate(`${ENTRY_PATH}/${record.groupMemberId}/edit`);

  const handleDelete = async () => {
    if (!selected) return;
    if (selected.memberStatus === 'Withdrawn') {
      window.alert('This enrollment is already withdrawn.');
      return;
    }
    if (
      selected.memberStatus === 'Active' &&
      groupRunning(groups, selected.groupId)
    ) {
      window.alert(
        'Cannot withdraw an Active enrollment while the chit group is running.'
      );
      return;
    }
    if (selected.memberStatus !== 'Pending' && selected.memberStatus !== 'Active') {
      window.alert('Only Pending or Active enrollments can be withdrawn from this list.');
      return;
    }
    if (!window.confirm(`Withdraw enrollment for ${selected.memberName ?? 'subscriber'}?`)) return;
    setDeleteBusy(true);
    try {
      await groupSubscriberApi.withdraw(selected.groupMemberId, 'Withdrawn from enrollment list');
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to withdraw enrollment.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const underDev = (label: string) => () => window.alert(`${label} is under development.`);

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Active Enrollments List"
        description="Filter enrollments by branch, group, and date. Select a row to edit or withdraw."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 d-flex align-items-center gap-2 text-uppercase fw-bold">
            <UserRound size={16} className="text-primary" />
            Enrollment List
          </h3>
          <div className="text-muted small">
            Page {page} of {totalPages} · Total: {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterGroupId('');
              }}
            >
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Groups</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All Groups</option>
              {(filterBranchId
                ? groups.filter((g) => String(g.branchId) === filterBranchId)
                : groups
              ).map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupCode} — {group.groupName}
                </option>
              ))}
            </select>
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
              {[15, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Name</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Subscriber name or code"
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
                <th>Group</th>
                <th>Tkt</th>
                <th>Subscriber</th>
                <th>PymtType</th>
                <th>Enrol Date</th>
                <th>Collection Agent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    No enrollments found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.groupMemberId}
                    className={selectedId === row.groupMemberId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.groupMemberId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-enrollment"
                        checked={selectedId === row.groupMemberId}
                        onChange={() => setSelectedId(row.groupMemberId)}
                        aria-label={`Select ${row.memberName}`}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{row.groupName ?? row.groupCode ?? '—'}</div>
                      <div className="text-muted small">{row.groupCode}</div>
                    </td>
                    <td>{row.ticketNumber ?? '—'}</td>
                    <td>
                      <div className="fw-semibold">{row.memberName ?? '—'}</div>
                      <div className="text-muted small">{row.memberCode}</div>
                    </td>
                    <td>{paymentModeFromRecord(row)}</td>
                    <td>{formatDate(row.enrollmentDate)}</td>
                    <td>{row.agentName ?? '—'}</td>
                    <td>
                      <StatusBadge>{row.memberStatus}</StatusBadge>
                    </td>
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
              onClick={() => selected && openEdit(selected)}
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={underDev('Adj.Ins')}
            >
              Adj.Ins
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={underDev('FORM-B')}>
              FORM-B
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || deleteBusy}
              onClick={() => void handleDelete()}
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
      </div>
    </div>
  );
}