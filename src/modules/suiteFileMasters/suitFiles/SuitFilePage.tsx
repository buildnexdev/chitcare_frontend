import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { suitFileApi, type SuitFileRecord } from '../../../services/suitFileService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const LIST_PATH = '/suite-file-masters/suit-files';
const ENTRY_PATH = '/suite-file-masters/suit-files/add';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        maximumFractionDigits: 2,
      });

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

const chitRef = (row: SuitFileRecord) => {
  if (row.chitReference) return row.chitReference;
  const group = row.chitGroupCode || row.chitGroupName || '';
  const chit = row.chitNumber || '';
  if (group && chit) return `${group} - ${chit}`;
  return group || chit || '—';
};

export default function SuitFilePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<SuitFileRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterChitGroupId, setFilterChitGroupId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');

  const [applied, setApplied] = useState({
    branchId: '',
    chitGroupId: '',
    dateRange: 'current-year',
  });

  const filterGroups = useMemo(
    () =>
      filterBranchId
        ? allGroups.filter((group) => group.branchId === Number(filterBranchId))
        : allGroups,
    [allGroups, filterBranchId]
  );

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
      const result = await suitFileApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        dateFrom: dates.from,
        dateTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load suit files.'));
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
  const selected = records.find((row) => row.suitFileId === selectedId) ?? null;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list suit files.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      chitGroupId: filterChitGroupId,
      dateRange,
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterBranchId('');
    setFilterChitGroupId('');
    setDateRange('current-year');
    setPage(1);
    setApplied({ branchId: '', chitGroupId: '', dateRange: 'current-year' });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${LIST_PATH}/edit/${selected.suitFileId}`);
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm(`Delete suit file for "${selected.subscriberName}"?`)) return;
    setBusy(true);
    try {
      await suitFileApi.remove(selected.suitFileId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete suit file.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Suit File Info Entry List"
        description="Masters → Suit files → Suit file info Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">New Suitfile Information List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-2">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterChitGroupId('');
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
          <div className="col-md-3">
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
          <div className="col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="current-year">Current Year</option>
              <option value="last-year">Last Year</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="col-md-2">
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
              Go To Main Menu
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>Chit Ref.</th>
                <th>Name</th>
                <th>SF Date</th>
                <th>Suit Number</th>
                <th className="text-end">Prin. Amount</th>
                <th className="text-end">Claim Amt</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    Select a branch and click View to load suit files.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No suit files found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.suitFileId}
                    className={selectedId === row.suitFileId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.suitFileId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-suit-file"
                        checked={selectedId === row.suitFileId}
                        onChange={() => setSelectedId(row.suitFileId)}
                        aria-label={`Select ${row.subscriberName}`}
                      />
                    </td>
                    <td>{chitRef(row)}</td>
                    <td>{row.subscriberName}</td>
                    <td>{formatDate(row.suitFileDate)}</td>
                    <td>{row.suitNumber || '—'}</td>
                    <td className="text-end">{money(row.principalAmount)}</td>
                    <td className="text-end">{money(row.claimAmount)}</td>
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
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy}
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
