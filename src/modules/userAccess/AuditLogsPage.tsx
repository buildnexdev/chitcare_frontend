import { Download, Eye, Search, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getApiMessage } from '../../services/apiEnvelope';
import { auditLogApi, type AuditLogRecord } from '../../services/auditLogService';
import '../../styles/employee-list.css';

type LookupState = {
  users: Array<{ userId: number; name: string }>;
  modules: string[];
  actions: string[];
  branches: Array<{ branchId: number; branchName: string }>;
};

type Filters = {
  userId: string;
  moduleName: string;
  action: string;
  branchId: string;
  dateFrom: string;
  dateTo: string;
  search: string;
};

const emptyFilters = (): Filters => ({
  userId: '',
  moduleName: '',
  action: '',
  branchId: '',
  dateFrom: '',
  dateTo: '',
  search: '',
});

const downloadCsv = (filename: string, rows: AuditLogRecord[]) => {
  const headers = [
    'User',
    'Module',
    'Page',
    'Action',
    'Record ID',
    'Old Value',
    'New Value',
    'Branch',
    'IP Address',
    'Date Time',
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
        row.moduleName,
        row.pageName,
        row.action,
        row.recordId,
        row.oldValue,
        row.newValue,
        row.branchName,
        row.ipAddress,
        row.dateTime,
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

export default function AuditLogsPage() {
  const [records, setRecords] = useState<AuditLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(emptyFilters());
  const [applied, setApplied] = useState<Filters>(emptyFilters());
  const [lookups, setLookups] = useState<LookupState>({
    users: [],
    modules: [],
    actions: [],
    branches: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AuditLogRecord | null>(null);
  const pageSize = 20;

  const loadLookups = useCallback(async () => {
    try {
      const result = (await auditLogApi.lookups()) as LookupState;
      setLookups({
        users: result.users ?? [],
        modules: result.modules ?? [],
        actions: result.actions ?? [],
        branches: result.branches ?? [],
      });
    } catch {
      setLookups({ users: [], modules: [], actions: [], branches: [] });
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await auditLogApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        userId: applied.userId || undefined,
        moduleName: applied.moduleName || undefined,
        action: applied.action || undefined,
        branchId: applied.branchId || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load audit logs.'));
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
          <h2 className="h4 mb-0">Audit Logs</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Read-only system activity trail — view and export only
          </p>
        </div>
        <div className="page-header-actions">
          <span className="badge text-bg-secondary align-self-center">
            <ShieldAlert size={14} className="me-1" />
            Read-only
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={records.length === 0}
            onClick={() => downloadCsv(`audit-logs-page-${page}.csv`, records)}
          >
            <Download size={16} className="me-1" />
            Export
          </button>
        </div>
      </div>

      <div className="alert alert-info py-2">
        Audit logs cannot be edited or deleted. Use filters and export for investigation.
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
              <label className="form-label">Module</label>
              <select
                className="form-select"
                value={filters.moduleName}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, moduleName: event.target.value }))
                }
              >
                <option value="">All modules</option>
                {lookups.modules.map((moduleName) => (
                  <option key={moduleName} value={moduleName}>
                    {moduleName}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Action</label>
              <select
                className="form-select"
                value={filters.action}
                onChange={(event) => setFilters((prev) => ({ ...prev, action: event.target.value }))}
              >
                <option value="">All actions</option>
                {lookups.actions.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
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
            <div className="col-md-7">
              <label className="form-label">Search</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <Search size={16} />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="User, module, page, record ID..."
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
            <div className="col-md-3">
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
        <div className="emp-row-empty">No audit logs found.</div>
      ) : (
        <div className="table-responsive role-table-wrap">
          <table className="table role-table align-middle mb-0">
            <thead>
              <tr>
                <th>User</th>
                <th>Module</th>
                <th>Page</th>
                <th>Action</th>
                <th>Record ID</th>
                <th>Branch</th>
                <th>IP</th>
                <th>Date/Time</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.auditLogId}>
                  <td className="fw-semibold">{record.userName || '-'}</td>
                  <td>{record.moduleName || '-'}</td>
                  <td>{record.pageName || '-'}</td>
                  <td>
                    <span className="badge text-bg-light border">{record.action}</span>
                  </td>
                  <td>{record.recordId || '-'}</td>
                  <td>{record.branchName || '-'}</td>
                  <td>{record.ipAddress || '-'}</td>
                  <td>{record.dateTime ? String(record.dateTime).slice(0, 19) : '-'}</td>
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
          Showing {records.length} of {total} records (read-only)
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
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Audit Log Details</h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setDetail(null)}
                  />
                </div>
                <div className="modal-body">
                  <dl className="row mb-3 small">
                    <dt className="col-3">User</dt>
                    <dd className="col-9">{detail.userName || '-'}</dd>
                    <dt className="col-3">Module / Page</dt>
                    <dd className="col-9">
                      {(detail.moduleName || '-') + ' / ' + (detail.pageName || '-')}
                    </dd>
                    <dt className="col-3">Action</dt>
                    <dd className="col-9">{detail.action}</dd>
                    <dt className="col-3">Record ID</dt>
                    <dd className="col-9">{detail.recordId || '-'}</dd>
                    <dt className="col-3">Branch</dt>
                    <dd className="col-9">{detail.branchName || '-'}</dd>
                    <dt className="col-3">IP</dt>
                    <dd className="col-9">{detail.ipAddress || '-'}</dd>
                    <dt className="col-3">Date/Time</dt>
                    <dd className="col-9">
                      {detail.dateTime ? String(detail.dateTime).slice(0, 19) : '-'}
                    </dd>
                  </dl>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Old Value</label>
                      <pre
                        className="border rounded p-2 bg-light small mb-0"
                        style={{ whiteSpace: 'pre-wrap', maxHeight: 220, overflow: 'auto' }}
                      >
                        {detail.oldValue || '-'}
                      </pre>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">New Value</label>
                      <pre
                        className="border rounded p-2 bg-light small mb-0"
                        style={{ whiteSpace: 'pre-wrap', maxHeight: 220, overflow: 'auto' }}
                      >
                        {detail.newValue || '-'}
                      </pre>
                    </div>
                  </div>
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
