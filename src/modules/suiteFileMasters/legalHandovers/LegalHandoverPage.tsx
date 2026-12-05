import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../../services/chitGroupService';
import {
  legalHandoverApi,
  type LegalHandoverRecord,
} from '../../../services/legalHandoverService';
import '../../../styles/employee-list.css';

const LIST_PATH = '/suite-file-masters/legal-handovers';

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

export default function LegalHandoverPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<LegalHandoverRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterChitGroupId, setFilterChitGroupId] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    chitGroupId: '',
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
      const result = await legalHandoverApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: Number(applied.branchId),
        chitGroupId: applied.chitGroupId ? Number(applied.chitGroupId) : undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load legal handovers.'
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
      setError('Select a branch to list legal handovers.');
      return;
    }
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      chitGroupId: filterChitGroupId,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
    });
  };

  const handleDelete = async (record: LegalHandoverRecord) => {
    if (!window.confirm(`Delete handover "${record.handoverReference}"?`)) return;
    try {
      await legalHandoverApi.remove(record.handoverId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to delete handover.'
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Legal Handovers</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Handover cases from branch to legal department
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="New Handover"
            aria-label="New Handover"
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
                  {g.groupCode} — {g.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Handover From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Handover To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Reference, subscriber..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
              />
            </div>
          </div>
          <div className="col-md-1">
            <button type="button" className="btn btn-primary w-100" onClick={applyFilters}>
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
                <th>Reference</th>
                <th>Branch</th>
                <th>Chit Group</th>
                <th>Chit No.</th>
                <th>Subscriber</th>
                <th className="text-end">Principal</th>
                <th className="text-end">Total Dues</th>
                <th className="text-end">Paid</th>
                <th className="text-end">Interest</th>
                <th>Handover Date</th>
                <th>Legal Dept.</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    Select a branch and click Apply to load handovers.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    Loading...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center text-muted py-4">
                    No handovers found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.handoverId}>
                    <td className="fw-semibold">{r.handoverReference}</td>
                    <td>{r.branchName || '-'}</td>
                    <td>{r.chitGroupCode || r.chitGroupName || '-'}</td>
                    <td>{r.chitNumber || '-'}</td>
                    <td>{r.subscriberName}</td>
                    <td className="text-end">{money(r.principalOutstanding)}</td>
                    <td className="text-end">{money(r.totalDues)}</td>
                    <td className="text-end">{money(r.totalPaidAmount)}</td>
                    <td className="text-end">{money(r.interestAmount)}</td>
                    <td>{formatDate(r.handoverDate)}</td>
                    <td>{r.legalDepartmentName || '-'}</td>
                    <td>
                      <span className="badge text-bg-secondary">{r.handoverStatus}</span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/edit/${r.handoverId}?view=1`)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/edit/${r.handoverId}`)}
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
