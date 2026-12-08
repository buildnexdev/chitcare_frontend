import {
  Eye,
  Layers3,
  Pencil,
  Plus,
  Power,
  Search,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { resolveBackNavigation } from '../../utils/backNavigation';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { memberApi, type MemberListRecord } from '../../services/memberService';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/member-management';
const ENTRY_PATH = '/masters/member-management/add';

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

const displayRelation = (record: MemberListRecord) => record.fatherHusbandName?.trim() || '—';

export default function MemberPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<MemberListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    dateRange: 'current-year',
    search: '',
  });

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
      const result = await memberApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        registrationDateFrom: dates.from,
        registrationDateTo: dates.to,
      });
      setRecords(result.data);
      setTotal(result.total);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to load members.'));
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.memberId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      dateRange,
      search: search.trim(),
    });
  };

  const resetFilters = () => {
    setFilterBranchId('');
    setDateRange('current-year');
    setSearch('');
    setPage(1);
    setApplied({
      branchId: '',
      dateRange: 'current-year',
      search: '',
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: MemberListRecord) =>
    navigate(`${LIST_PATH}/${record.memberId}/edit`);
  const openView = (record: MemberListRecord) =>
    navigate(`${LIST_PATH}/${record.memberId}/view`);

  const handleDeactivate = async (record: MemberListRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate member "${record.memberName}"?`)) return;
    try {
      await memberApi.deactivate(record.memberId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to deactivate member.'));
    }
  };

  const handleActivate = async (record: MemberListRecord) => {
    if (record.status === 'Active') return;
    if (!window.confirm(`Activate member "${record.memberName}"?`)) return;
    try {
      await memberApi.activate(record.memberId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to activate member.'));
    }
  };

  const handleGroups = (record: MemberListRecord) => {
    if (record.chitGroups > 0) {
      navigate('/chit-group/group-subscribers', {
        state: { memberId: record.memberId, memberName: record.memberName },
      });
      return;
    }
    window.alert(`${record.memberName} is not enrolled in any chit group yet.`);
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    resetFilters();
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Members Registration List"
        description="Search and manage registered members. Select a row to edit, view, activate, or review group enrollment."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
        actions={
          <button
            type="button"
            className="btn btn-primary d-inline-flex align-items-center gap-2"
            onClick={openCreate}
          >
            <Plus size={16} />
            New
          </button>
        }
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 d-flex align-items-center gap-2 text-uppercase fw-bold">
            <UserRound size={16} className="text-primary" />
            Member List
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
            <label className="form-label small mb-1">Name / Mobile</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search members"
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
                <th>Name</th>
                <th>S/O · D/O</th>
                <th>Place</th>
                <th>Phone</th>
                <th>Status</th>
                <th className="text-center">Groups</th>
                <th style={{ width: 56 }} />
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
                    No members found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.memberId}
                    className={selectedId === row.memberId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.memberId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-member"
                        checked={selectedId === row.memberId}
                        onChange={() => setSelectedId(row.memberId)}
                        aria-label={`Select ${row.memberName}`}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{row.memberName}</div>
                      <div className="text-muted small">{row.memberCode}</div>
                    </td>
                    <td>{displayRelation(row)}</td>
                    <td>{row.place?.trim() || '—'}</td>
                    <td>{row.mobileNumber}</td>
                    <td>
                      <StatusBadge>{row.status}</StatusBadge>
                    </td>
                    <td className="text-center">{row.chitGroups}</td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        title="View member"
                        onClick={() => openView(row)}
                      >
                        <Eye size={14} />
                      </button>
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
              className="btn btn-outline-success d-inline-flex align-items-center gap-2"
              disabled={!selected || selected.status === 'Active'}
              onClick={() => selected && void handleActivate(selected)}
            >
              <Power size={15} />
              Activate
            </button>
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={!selected || selected.status === 'Inactive'}
              onClick={() => selected && void handleDeactivate(selected)}
            >
              <Power size={15} />
              Deactivate
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => selected && openView(selected)}
            >
              <Eye size={15} />
              View
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => selected && handleGroups(selected)}
            >
              <Layers3 size={15} />
              Groups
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
          <strong>New</strong> — register a member · <strong>Edit</strong> — update selected ·{' '}
          <strong>Activate / Deactivate</strong> — change status · <strong>Groups</strong> — open
          group subscribers when enrolled.
        </div>
      </div>
    </div>
  );
}