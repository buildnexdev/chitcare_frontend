/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role page for the roles.
 */
import {
  FileDown,
  FileSpreadsheet,
  KeyRound,
  LayoutGrid,
  Pencil,
  Plus,
  Power,
  Shield,
  Table2,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { roleApi, type RoleRecord } from '../../services/roleService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import {
  exportReportExcel,
  exportReportPdf,
  type ReportExportInput,
} from '../reports/enrollments/reportExport';
import { ReportCard, ReportStat, ReportTableState } from '../reports/enrollments/reportShared';
import { SecurityPager, SecuritySearch } from '../userAccess/securityShared';
import '../../styles/employee-list.css';

const LIST_PATH = '/user-access/role-management';
const ENTRY_PATH = '/user-access/role-management/add';
const PERMISSION_PATH = '/user-access/user-access-control';
const VIEW_KEY = 'chitsolution-role-view';

/*
 * This function is used to define the ViewMode type.
*/
type ViewMode = 'table' | 'grid';

/*
 * This function is used to define the loadAllRoles type.
*/
const loadAllRoles = async (search: string) => {
  const exportPageSize = 100;
  const first = await roleApi.list({ page: 1, pageSize: exportPageSize, search: search || undefined });
  const rows = [...(first.data ?? [])];
  const pages = Math.max(1, Math.ceil((first.total ?? rows.length) / exportPageSize));
  for (let current = 2; current <= pages; current += 1) {
    const next = await roleApi.list({ page: current, pageSize: exportPageSize, search: search || undefined });
    rows.push(...(next.data ?? []));
  }
  return rows;
};

/*
 * This function is used to define the rolesExport type.
*/
const rolesExport = (rows: RoleRecord[], search: string): ReportExportInput => ({
  title: 'Roles List',
  fileName: 'roles-list',
  meta: [
    ['Total roles', String(rows.length)],
    ...(search ? ([['Search', search]] as [string, string][]) : []),
  ],
  columns: [
    { header: 'S.No', align: 'center' },
    { header: 'Role Code' },
    { header: 'Role' },
    { header: 'Description' },
    { header: 'Status', align: 'center' },
  ],
  rows: rows.map((row, index) => [
    index + 1,
    row.roleCode,
    row.roleName,
    row.description || '—',
    row.isActive ? 'Active' : 'Inactive',
  ]),
});

/*
 * This function is used to define the RolePage type.
*/
export default function RolePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<RoleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'table'
  );

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode);
  }, [viewMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await roleApi.list({ page, pageSize, search: search || undefined });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load roles.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const runExport = async (kind: 'pdf' | 'excel') => {
    setExporting(kind);
    try {
      const rows = await loadAllRoles(search);
      if (!rows.length) {
        showNotification('Export', 'No roles available to export.', 'warning');
        return;
      }
      const input = rolesExport(rows, search);
      if (kind === 'pdf') exportReportPdf(input);
      else exportReportExcel(input);
    } catch (err: unknown) {
      showNotification('Export failed', getApiMessage(err, 'Unable to export roles.'), 'danger');
    } finally {
      setExporting(null);
    }
  };

  const handleToggleActive = async (row: RoleRecord) => {
    const verb = row.isActive ? 'Deactivate' : 'Activate';
    if (!window.confirm(`${verb} role "${row.roleName}"?`)) return;
    setBusyId(row.roleID);
    try {
      if (row.isActive) await roleApi.deactivate(row.roleID);
      else await roleApi.activate(row.roleID);
      await loadRecords();
      showNotification(`Role ${row.isActive ? 'deactivated' : 'activated'}`, row.roleName, 'success');
    } catch (err: unknown) {
      showNotification(`${verb} failed`, getApiMessage(err, `Unable to ${verb.toLowerCase()} role.`), 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row: RoleRecord) => {
    if (!window.confirm(`Delete role "${row.roleName}"? This cannot be undone.`)) return;
    setBusyId(row.roleID);
    try {
      await roleApi.remove(row.roleID);
      await loadRecords();
      showNotification('Role deleted', `${row.roleName} was deleted successfully.`, 'success');
    } catch (err: unknown) {
      showNotification('Delete failed', getApiMessage(err, 'Unable to delete role.'), 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const activeOnPage = records.filter((row) => row.isActive).length;

  const statusPill = (row: RoleRecord) => (
    <span className={`sec-pill ${row.isActive ? 'sec-pill--success' : 'sec-pill--muted'}`}>
      {row.isActive ? 'Active' : 'Inactive'}
    </span>
  );

  const rowActions = (row: RoleRecord) => {
    const busy = busyId === row.roleID;
    return (
      <div className="sec-row-actions">
        <button
          type="button"
          className="btn btn-outline-primary sec-icon-btn"
          title={`Edit ${row.roleName}`}
          aria-label={`Edit ${row.roleName}`}
          onClick={() => navigate(`${LIST_PATH}/${row.roleID}/edit`)}
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary sec-icon-btn"
          title={`Permissions for ${row.roleName}`}
          aria-label={`Permissions for ${row.roleName}`}
          onClick={() => navigate(PERMISSION_PATH)}
        >
          <KeyRound size={14} />
        </button>
        <button
          type="button"
          className={`btn sec-icon-btn ${row.isActive ? 'btn-outline-warning' : 'btn-outline-success'}`}
          title={row.isActive ? 'Deactivate' : 'Activate'}
          aria-label={`${row.isActive ? 'Deactivate' : 'Activate'} ${row.roleName}`}
          disabled={busy}
          onClick={() => void handleToggleActive(row)}
        >
          <Power size={14} />
        </button>
        <button
          type="button"
          className="btn btn-outline-danger sec-icon-btn"
          title={`Delete ${row.roleName}`}
          aria-label={`Delete ${row.roleName}`}
          disabled={busy}
          onClick={() => void handleDelete(row)}
        >
          {busy ? (
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          ) : (
            <Trash2 size={14} />
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Roles"
        description="Create roles and control which users can do what across the application."
        icon={Shield}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
        actions={
          <button
            type="button"
            className="btn btn-primary rpt-btn rpt-btn--primary"
            onClick={() => navigate(ENTRY_PATH)}
          >
            <Plus size={15} />
            Add Role
          </button>
        }
      />

      <div className="rpt-stats">
        <ReportStat label="Total Roles" value={total} tone="primary" />
        <ReportStat label="Active (this page)" value={activeOnPage} tone="success" />
        <ReportStat label="Inactive (this page)" value={records.length - activeOnPage} tone="warning" />
      </div>

      <ReportCard
        title="Roles List"
        subtitle="Edit a role, open its permissions, or switch it on and off."
        icon={Shield}
      >
        <div className="sec-toolbar">
          <SecuritySearch
            value={searchInput}
            placeholder="Search by role code, name or description…"
            onChange={setSearchInput}
          />
          <div className="sec-toolbar-actions">
            <div className="sec-view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={viewMode === 'table' ? 'is-active' : ''}
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
                title="Table view"
              >
                <Table2 size={15} />
              </button>
              <button
                type="button"
                className={viewMode === 'grid' ? 'is-active' : ''}
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                title="Card view"
              >
                <LayoutGrid size={15} />
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline-success rpt-btn"
              disabled={exporting !== null || total === 0}
              onClick={() => void runExport('excel')}
            >
              {exporting === 'excel' ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              ) : (
                <FileSpreadsheet size={15} />
              )}
              Excel
            </button>
            <button
              type="button"
              className="btn btn-outline-danger rpt-btn"
              disabled={exporting !== null || total === 0}
              onClick={() => void runExport('pdf')}
            >
              {exporting === 'pdf' ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              ) : (
                <FileDown size={15} />
              )}
              PDF
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        {viewMode === 'table' || loading || records.length === 0 ? (
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>S.No</th>
                  <th>Role Code</th>
                  <th>Role</th>
                  <th>Description</th>
                  <th className="text-center">Status</th>
                  <th className="text-center" style={{ width: 170 }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={6}
                  loading={loading}
                  empty={records.length === 0}
                  emptyText={search ? `No roles match "${search}".` : 'No roles created yet.'}
                />
                {!loading
                  ? records.map((row, index) => (
                      <tr key={row.roleID}>
                        <td>{(page - 1) * pageSize + index + 1}</td>
                        <td>
                          <span className="sec-code">{row.roleCode}</span>
                        </td>
                        <td className="fw-semibold text-nowrap">{row.roleName}</td>
                        <td className="text-muted">{row.description || '—'}</td>
                        <td className="text-center">{statusPill(row)}</td>
                        <td className="text-center">{rowActions(row)}</td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="sec-role-grid">
            {records.map((row) => (
              <article key={row.roleID} className="sec-role-card">
                <div className="sec-role-card-top">
                  <span className="rpt-card-icon" aria-hidden="true">
                    <Shield size={18} />
                  </span>
                  {statusPill(row)}
                </div>
                <div>
                  <h4>{row.roleName}</h4>
                  <span className="sec-code">{row.roleCode}</span>
                </div>
                <p>{row.description || 'No description.'}</p>
                <div className="sec-role-card-foot">{rowActions(row)}</div>
              </article>
            ))}
          </div>
        )}

        <SecurityPager
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </ReportCard>
    </div>
  );
}
