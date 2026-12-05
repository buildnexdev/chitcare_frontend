import { Eye, Pencil, Plus, Power, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { suitCauseApi, type SuitCauseRecord } from '../../../services/suitCauseService';
import '../../../styles/employee-list.css';

const LIST_PATH = '/suite-file-masters/suit-causes';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

export default function SuitCausePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<SuitCauseRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [applied, setApplied] = useState({ status: '', dateFrom: '', dateTo: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await suitCauseApi.list({
        page,
        pageSize,
        search: query || undefined,
        status: applied.status || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load suit causes.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const applyFilters = () => {
    setPage(1);
    setQuery(search.trim());
    setApplied({
      status: filterStatus,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
    });
  };

  const handleDeactivate = async (record: SuitCauseRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate suit cause "${record.suitCauseName}"?`)) return;
    try {
      await suitCauseApi.deactivate(record.suitCauseId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate suit cause.'
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Suit Causes</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Legal suit cause master for suite files</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="New Suit Cause"
            aria-label="New Suit Cause"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Code, name..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Created From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              onChange={(event) => setFilterDateFrom(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Created To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              onChange={(event) => setFilterDateTo(event.target.value)}
            />
          </div>
          <div className="col-md-3 d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
              Apply
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Description</th>
                <th>Created Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    Loading suit causes...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No suit causes found.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.suitCauseId}>
                    <td className="fw-semibold">{record.suitCauseCode}</td>
                    <td>{record.suitCauseName}</td>
                    <td className="text-truncate" style={{ maxWidth: 280 }}>
                      {record.description || '-'}
                    </td>
                    <td>{formatDate(record.createdAt)}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.status === 'Active' ? 'text-bg-success' : 'text-bg-secondary'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() =>
                            navigate(`${LIST_PATH}/edit/${record.suitCauseId}?view=1`)
                          }
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/edit/${record.suitCauseId}`)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          disabled={record.status === 'Inactive'}
                          onClick={() => void handleDeactivate(record)}
                        >
                          <Power size={14} />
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
          Showing {records.length} of {total} suit causes
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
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
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}