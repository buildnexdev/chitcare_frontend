import { Download, LayoutGrid, Pencil, Plus, Shield, Table2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { roleApi, type RoleRecord } from '../../services/roleService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/user-access/role-management';
const ENTRY_PATH = '/user-access/role-management/add';
const PAGE_SIZES = [10, 25, 50, 100];
const VIEW_KEY = 'chitsolution-role-view';

type ViewMode = 'table' | 'grid';

const escapeCsv = (value: unknown) => {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadRolesExcel = (rows: RoleRecord[]) => {
  const headers = ['Role Code', 'Role Name', 'Description'];
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      [row.roleCode, row.roleName, row.description].map(escapeCsv).join(',')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `roles-list-${stamp}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function RolePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<RoleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(VIEW_KEY);
    return saved === 'grid' || saved === 'table' ? saved : 'table';
  });

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode);
  }, [viewMode]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await roleApi.list({ page, pageSize });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load roles.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rangeLabel = useMemo(() => {
    if (total === 0) return 'Showing 0 records';
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);
    return `Showing ${from} to ${to} of ${total} records`;
  }, [page, pageSize, total]);

  const exportExcel = async () => {
    setExporting(true);
    setError(null);
    try {
      const exportPageSize = 100;
      const first = await roleApi.list({ page: 1, pageSize: exportPageSize });
      const allRows = [...(first.data ?? [])];
      const exportTotal = first.total ?? allRows.length;
      const pages = Math.max(1, Math.ceil(exportTotal / exportPageSize));

      for (let current = 2; current <= pages; current += 1) {
        const next = await roleApi.list({ page: current, pageSize: exportPageSize });
        allRows.push(...(next.data ?? []));
      }

      if (!allRows.length) {
        setError('No role records available to download.');
        showNotification('Excel download', 'No role records available to download.', 'warning');
        return;
      }
      downloadRolesExcel(allRows);
      showNotification('Excel download', 'Roles exported successfully.', 'success');
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to download Excel file.');
      setError(message);
      showNotification('Excel download failed', message, 'danger');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (row: RoleRecord) => {
    if (!window.confirm(`Delete role "${row.roleName}"?`)) return;
    setDeletingId(row.roleID);
    setError(null);
    try {
      await roleApi.remove(row.roleID);
      await loadRecords();
      showNotification('Role deleted', `${row.roleName} was deleted successfully.`, 'success');
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to delete role.');
      setError(message);
      showNotification('Delete failed', message, 'danger');
    } finally {
      setDeletingId(null);
    }
  };

  const renderEditButton = (row: RoleRecord) => (
    <button
      type="button"
      className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
      onClick={() => navigate(`${LIST_PATH}/${row.roleID}/edit`)}
      title={`Edit ${row.roleName}`}
    >
      <Pencil size={14} />
      Edit
    </button>
  );

  const renderDeleteButton = (row: RoleRecord) => (
    <button
      type="button"
      className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
      onClick={() => void handleDelete(row)}
      disabled={deletingId === row.roleID}
      title={`Delete ${row.roleName}`}
    >
      {deletingId === row.roleID ? (
        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
      ) : (
        <Trash2 size={14} />
      )}
      Delete
    </button>
  );

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Roles List"
        description="Security → Roles → Roles Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h3 className="h6 mb-0 text-uppercase fw-bold">Roles List</h3>
            <span className="badge text-bg-primary-subtle border text-primary-emphasis px-2 py-1">
              Total: {total}
            </span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="btn-group" role="group" aria-label="View mode">
              <button
                type="button"
                className={`btn btn-outline-secondary btn-sm${viewMode === 'table' ? ' active' : ''}`}
                onClick={() => setViewMode('table')}
                title="Table view"
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
              >
                <Table2 size={15} />
              </button>
              <button
                type="button"
                className={`btn btn-outline-secondary btn-sm${viewMode === 'grid' ? ' active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid view"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-2"
              onClick={() => void exportExcel()}
              disabled={exporting || total === 0}
              title="Download Excel"
            >
              {exporting ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              ) : (
                <Download size={15} />
              )}
              Excel Download
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
              onClick={() => navigate(ENTRY_PATH)}
            >
              <Plus size={15} />
              Add Role
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        {loading ? (
          <div className="ui-inline-loader" role="status" aria-label="Loading">
            <span className="ui-loading-spinner-ring" aria-hidden="true" />
            <span>Loading…</span>
          </div>
        ) : records.length === 0 ? (
          <div className="emp-row-empty">No roles found.</div>
        ) : viewMode === 'table' ? (
          <div className="table-responsive">
            <table className="table table-bordered table-sm table-hover align-middle mb-0 branch-list-table">
              <thead className="table-light">
                <tr>
                  <th>Role Code</th>
                  <th>Role</th>
                  <th>Description</th>
                  <th style={{ width: 180 }} className="text-center">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {records.map((row) => (
                  <tr key={row.roleID}>
                    <td className="fw-semibold">{row.roleCode}</td>
                    <td>{row.roleName}</td>
                    <td>{row.description || '—'}</td>
                    <td className="text-center">
                      <div className="d-inline-flex flex-wrap justify-content-center gap-1">
                        {renderEditButton(row)}
                        {renderDeleteButton(row)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="branch-grid">
            {records.map((row) => (
              <article key={row.roleID} className="branch-grid-card">
                <div className="branch-grid-card-top">
                  <div className="branch-grid-icon" aria-hidden="true">
                    <Shield size={18} />
                  </div>
                  <div className="branch-grid-actions">
                    {renderEditButton(row)}
                    {renderDeleteButton(row)}
                  </div>
                </div>
                <div className="branch-grid-body">
                  <div className="branch-grid-code">{row.roleCode}</div>
                  <h3 className="branch-grid-name">{row.roleName}</h3>
                  <p className="branch-grid-meta">
                    <strong>Description:</strong> {row.description || '—'}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="small text-muted fw-semibold">{rangeLabel}</div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <label className="small text-muted mb-0 d-inline-flex align-items-center gap-2">
              Per page
              <select
                className="form-select form-select-sm"
                style={{ width: 84 }}
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1 || loading}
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
              disabled={page >= totalPages || loading}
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
