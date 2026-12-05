import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import { suitFileApi, CASE_STATUSES, type SuitFileRecord } from '../../../services/suitFileService';
import '../../../styles/employee-list.css';
const LIST_PATH = '/suite-file-masters/suit-files';
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      });
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';
export default function SuitFilePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<SuitFileRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterChitGroupId, setFilterChitGroupId] = useState('');
  const [filterCaseStatus, setFilterCaseStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    chitGroupId: '',
    caseStatus: '',
    dateFrom: '',
    dateTo: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;
  const filterGroups = useMemo(
    () =>
      filterBranchId
        ? allGroups.filter((g) => g.branchId === Number(filterBranchId))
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
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await suitFileApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: Number(applied.branchId),
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        caseStatus: applied.caseStatus || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load suit files.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, applied]);
  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);
  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);
  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list suit files.');
      return;
    }
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      chitGroupId: filterChitGroupId,
      caseStatus: filterCaseStatus,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
    });
  };
  const handleDelete = async (record: SuitFileRecord) => {
    if (!window.confirm(`Delete suit file "${record.suitFileCode}"?`)) return;
    try {
      await suitFileApi.remove(record.suitFileId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to delete suit file.'
      );
    }
  };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Suit Files</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Court suit file register</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="New Suit File"
            aria-label="New Suit File"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>
      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-2">
            <label className="form-label small mb-1">
              Branch <span className="text-danger">*</span>
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(e) => {
                setFilterBranchId(e.target.value);
                setFilterChitGroupId('');
              }}
            >
              <option value="">Select branch</option>
              {branches.map((b) => (
                <option key={b.branchID} value={String(b.branchID)}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Chit Group</label>
            <select
              className="form-select"
              value={filterChitGroupId}
              onChange={(e) => setFilterChitGroupId(e.target.value)}
              disabled={!filterBranchId}
            >
              <option value="">All</option>
              {filterGroups.map((g) => (
                <option key={g.groupId} value={String(g.groupId)}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Case Status</label>
            <select
              className="form-select"
              value={filterCaseStatus}
              onChange={(e) => setFilterCaseStatus(e.target.value)}
            >
              <option value="">All</option>
              {CASE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Code, suit no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
              />
            </div>
          </div>
          <div className="col-12">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
          </div>
        </div>
      </div>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 table-sm">
            <thead>
              <tr>
                <th>Chit Ref.</th>
                <th>Subscriber</th>
                <th>Suit Date</th>
                <th>Suit No.</th>
                <th>Court</th>
                <th>Advocate</th>
                <th className="text-end">Principal</th>
                <th className="text-end">Claim</th>
                <th className="text-end">Due</th>
                <th>Case Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Select a branch and click Apply to load suit files.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No suit files found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.suitFileId}>
                    <td className="fw-semibold">{r.chitReference || r.suitFileCode}</td>
                    <td>{r.subscriberName}</td>
                    <td>{formatDate(r.suitFileDate)}</td>
                    <td>{r.suitNumber || '-'}</td>
                    <td>{r.courtName || '-'}</td>
                    <td>{r.advocateName || '-'}</td>
                    <td className="text-end">{money(r.principalAmount)}</td>
                    <td className="text-end">{money(r.claimAmount)}</td>
                    <td className="text-end">{money(r.dueAmount)}</td>
                    <td>
                      <span className="badge text-bg-secondary">{r.caseStatus}</span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/edit/${r.suitFileId}?view=1`)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/edit/${r.suitFileId}`)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          onClick={() => void handleDelete(r)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total}
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
