import { Download, Eye, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  loginHistoryApi,
  type LoginHistoryRecord,
} from '../../services/loginHistoryService';
import '../../styles/employee-list.css';

type LookupState = {
  users: Array<{ userId: number; name: string }>;
  branches: Array<{ branchId: number; branchName: string }>;
  statuses: string[];
};

type Filters = {
  userId: string;
  branchId: string;
  dateFrom: string;
  dateTo: string;
  status: string;
  search: string;
};

const emptyFilters = (): Filters => ({
  userId: '',
  branchId: '',
  dateFrom: '',
  dateTo: '',
  status: '',
  search: '',
});

const downloadCsv = (filename: string, rows: LoginHistoryRecord[]) => {
  const headers = [
    'User Name',
    'Employee ID',
    'Branch',
    'Login Date',
    'Login Time',
    'Logout Time',
    'IP Address',
    'Browser',
    'Device',
    'Status',
    'Failure Reason',
  ];
  const escape = (value: unknown) => {
    const text = value == null ? '' : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      [
        row.userName,
        row.employeeId,
        row.branchName,
        row.loginDate,
        row.loginTime,
        row.logoutTime,
        row.ipAddress,
        row.browser,
        row.device,
        row.loginStatus,
        row.failureReason,
      ]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function LoginHistoryPage() {
  const [records, setRecords] = useState<LoginHistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(emptyFilters());
  const [applied, setApplied] = useState<Filters>(emptyFilters());
  const [lookups, setLookups] = useState<LookupState>({
    users: [],
    branches: [],
    statuses: ['Success', 'Failed'],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<LoginHistoryRecord | null>(null);
  const pageSize = 20;

  const loadLookups = useCallback(async () => {
    try {
      const result = (await loginHistoryApi.lookups()) as LookupState;
      setLookups({
        users: result.users ?? [],
        branches: result.branches ?? [],
        statuses: result.statuses?.length ? result.statuses : ['Success', 'Failed'],
      });
    } catch {
      setLookups({ users: [], branches: [], statuses: ['Success', 'Failed'] });
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loginHistoryApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        userId: applied.userId || undefined,
        branchId: applied.branchId || undefined,
        status: applied.status || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load login history.'));
    } finally {
      setLoading(false);
    }
  }, [page, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const applySearch = () => {
    setPage(1);
    setApplied({ ...filters, search: filters.search.trim() });
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Login History</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Read-only user login activity</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={records.length === 0}
            onClick={() => downloadCsv(`login-history-page-${page}.csv`, records)}
          >
            <Download size={16} className="me-1" />
            Export
          </button>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label">User</label>
              <select
                className="form-select"
                value={filters.userId}
                onChange={(event) => setFilters((prev) => ({ ...prev, userId: event.target.value }))}
              >
                <option value="">All users</option>
                {lookups.users.map((user) => (
                  <option key={user.userId} value={String(user.userId)}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Branch</label>
              <select
                className="form-select"
                value={filters.branchId}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, branchId: event.target.value }))
                }
              >
                <option value="">All branches</option>
                {lookups.branches.map((branch) => (
                  <option key={branch.branchId} value={String(branch.branchId)}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Date From</label>
              <input
                type="date"
                className="form-control"
                value={filters.dateFrom}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, dateFrom: event.target.value }))
                }
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Date To</label>
              <input
                type="date"
                className="form-control"
                value={filters.dateTo}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, dateTo: event.target.value }))
                }
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status}
                onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="">All</option>
                {lookups.statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-8">
              <label className="form-label">Search</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <Search size={16} />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="User, employee ID, IP..."
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((prev) => ({ ...prev, search: event.target.value }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applySearch();
                  }}
                />
              </div>
            </div>
            <div className="col-md-4">
              <button type="button" className="btn btn-primary w-100" onClick={applySearch}>
                <Search size={16} className="me-1" />
                Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {loading ? (
        <div className="emp-row-empty"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      ) : records.length === 0 ? (
        <div className="emp-row-empty">No login history found.</div>
      ) : (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th>User Name</th>
                <th>Employee ID</th>
                <th>Branch</th>
                <th>Login Date</th>
                <th>Login Time</th>
                <th>Logout Time</th>
                <th>IP Address</th>
                <th>Browser</th>
                <th>Device</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.loginHistoryId}>
                  <td className="fw-semibold">{record.userName || '-'}</td>
                  <td>{record.employeeId || '-'}</td>
                  <td>{record.branchName || '-'}</td>
                  <td>{record.loginDate || '-'}</td>
                  <td>{record.loginTime || '-'}</td>
                  <td>{record.logoutTime || '-'}</td>
                  <td>{record.ipAddress || '-'}</td>
                  <td>{record.browser || '-'}</td>
                  <td>{record.device || '-'}</td>
                  <td>
                    <span
                      className={`badge ${
                        record.loginStatus === 'Success' ? 'text-bg-success' : 'text-bg-danger'
                      }`}
                    >
                      {record.loginStatus}
                    </span>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      title="View Details"
                      onClick={() => setDetail(record)}
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} records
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

      {detail ? (
        <>
          <div className="modal-backdrop fade show" onClick={() => setDetail(null)} />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Login Details</h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setDetail(null)}
                  />
                </div>
                <div className="modal-body">
                  <dl className="row mb-0 small">
                    <dt className="col-4">User</dt>
                    <dd className="col-8">{detail.userName || '-'}</dd>
                    <dt className="col-4">Employee ID</dt>
                    <dd className="col-8">{detail.employeeId || '-'}</dd>
                    <dt className="col-4">Branch</dt>
                    <dd className="col-8">{detail.branchName || '-'}</dd>
                    <dt className="col-4">Login</dt>
                    <dd className="col-8">
                      {(detail.loginDate || '-') + ' ' + (detail.loginTime || '')}
                    </dd>
                    <dt className="col-4">Logout</dt>
                    <dd className="col-8">{detail.logoutTime || '-'}</dd>
                    <dt className="col-4">IP</dt>
                    <dd className="col-8">{detail.ipAddress || '-'}</dd>
                    <dt className="col-4">Browser</dt>
                    <dd className="col-8">{detail.browser || '-'}</dd>
                    <dt className="col-4">Device</dt>
                    <dd className="col-8">{detail.device || '-'}</dd>
                    <dt className="col-4">Status</dt>
                    <dd className="col-8">{detail.loginStatus}</dd>
                    <dt className="col-4">Failure</dt>
                    <dd className="col-8">{detail.failureReason || '-'}</dd>
                  </dl>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setDetail(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
