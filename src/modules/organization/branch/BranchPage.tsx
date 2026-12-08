import { Building2, Download, LayoutGrid, Pencil, Plus, Table2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const LIST_PATH = '/organization/branch-management';
const ENTRY_PATH = '/organization/branch-management/add';
const PAGE_SIZES = [10, 25, 50, 100];
const VIEW_KEY = 'chitsolution-branch-view';

type ViewMode = 'table' | 'grid';

const formatAddress = (row: BranchRecord) =>
  [row.branchAddressLine1, row.branchAddressLine2, row.branchAddressLine3, row.branchCity]
    .filter(Boolean)
    .join(', ') || '—';

const escapeCsv = (value: unknown) => {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadBranchesExcel = (rows: BranchRecord[]) => {
  const headers = [
    'Branch Code',
    'Branch Name',
    'Address 1',
    'Address 2',
    'Address 3',
    'City',
    'District',
    'State',
    'Country',
    'Pin Code',
    'Phone Number',
    'Manager',
    'Is Active',
    'Created By',
    'Updated By',
  ];
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      [
        row.branchCode,
        row.branchName,
        row.branchAddressLine1,
        row.branchAddressLine2,
        row.branchAddressLine3,
        row.branchCity,
        row.branchDistrict,
        row.branchState,
        row.branchCountry,
        row.branchPincode,
        row.branchPhoneNumber,
        row.managerName,
        row.isActive ? 'Active' : 'Inactive',
        row.createdByName,
        row.updatedByName,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `branches-list-${stamp}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function BranchPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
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
      const result = await branchApi.list({ page, pageSize });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load branches.'));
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
      const first = await branchApi.list({ page: 1, pageSize: exportPageSize });
      const allRows = [...(first.data ?? [])];
      const exportTotal = first.total ?? allRows.length;
      const pages = Math.max(1, Math.ceil(exportTotal / exportPageSize));

      for (let current = 2; current <= pages; current += 1) {
        const next = await branchApi.list({ page: current, pageSize: exportPageSize });
        allRows.push(...(next.data ?? []));
      }

      if (!allRows.length) {
        setError('No branch records available to download.');
        showNotification('Excel download', 'No branch records available to download.', 'warning');
        return;
      }
      downloadBranchesExcel(allRows);
      showNotification('Excel download', 'Branches exported successfully.', 'success');
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to download Excel file.');
      setError(message);
      showNotification('Excel download failed', message, 'danger');
    } finally {
      setExporting(false);
    }
  };

  const toggleActive = async (row: BranchRecord) => {
    setTogglingId(row.branchID);
    setError(null);
    try {
      await branchApi.update(row.branchID, {
        branchCode: row.branchCode,
        branchName: row.branchName,
        branchPhoneNumber: row.branchPhoneNumber,
        branchMailId: row.branchMailId,
        branchAddressLine1: row.branchAddressLine1,
        branchAddressLine2: row.branchAddressLine2,
        branchAddressLine3: row.branchAddressLine3,
        branchPincode: row.branchPincode,
        branchCity: row.branchCity,
        branchState: row.branchState,
        branchCountry: row.branchCountry,
        branchDistrict: row.branchDistrict,
        branchAccount: row.branchAccount,
        bankAccount: row.bankAccount,
        branchManagerID: row.branchManagerID,
        isActive: !row.isActive,
        isPublish: row.isPublish,
      });
      await loadRecords();
      showNotification(
        'Branch status',
        `${row.branchName} is now ${row.isActive ? 'inactive' : 'active'}.`,
        'success'
      );
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to update branch status.');
      setError(message);
      showNotification('Status update failed', message, 'danger');
    } finally {
      setTogglingId(null);
    }
  };

  const renderActiveButton = (row: BranchRecord) => (
    <div
      className="branch-active-toggle"
      title={row.isActive ? 'Active — click to set inactive' : 'Inactive — click to set active'}
    >
      {togglingId === row.branchID ? (
        <span className="spinner-border spinner-border-sm text-primary" role="status" aria-hidden="true" />
      ) : (
        <div className="form-check form-switch mb-0">
          <input
            className="form-check-input branch-active-switch"
            type="checkbox"
            role="switch"
            checked={row.isActive}
            onChange={() => void toggleActive(row)}
            id={`branch-active-${row.branchID}`}
            aria-label={`${row.branchName} is ${row.isActive ? 'active' : 'inactive'}`}
          />
        </div>
      )}
    </div>
  );

  const renderEditButton = (row: BranchRecord) => (
    <button
      type="button"
      className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
      onClick={() => navigate(`/organization/branch-management/${row.branchID}/edit`)}
      title={`Edit ${row.branchName}`}
    >
      <Pencil size={14} />
      Edit
    </button>
  );

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Branches List"
        description="Utilities → Branch Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h3 className="h6 mb-0 text-uppercase fw-bold">Branches List</h3>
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
              Add Branch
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
          <div className="emp-row-empty">No branches found.</div>
        ) : viewMode === 'table' ? (
          <div className="table-responsive">
            <table className="table table-bordered table-sm table-hover align-middle mb-0 branch-list-table">
              <thead className="table-light">
                <tr>
                  <th>Branch Code</th>
                  <th>Branch Name</th>
                  <th>Address</th>
                  <th>Phone Number</th>
                  <th style={{ width: 90 }} className="text-center">
                    Is Active
                  </th>
                  <th>Created By</th>
                  <th>Updated By</th>
                  <th style={{ width: 90 }} className="text-center">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody>
                {records.map((row) => (
                  <tr key={row.branchID}>
                    <td className="fw-semibold">{row.branchCode}</td>
                    <td>{row.branchName}</td>
                    <td>{formatAddress(row)}</td>
                    <td>{row.branchPhoneNumber || '—'}</td>
                    <td className="text-center">{renderActiveButton(row)}</td>
                    <td>{row.createdByName || '—'}</td>
                    <td>{row.updatedByName || '—'}</td>
                    <td className="text-center">{renderEditButton(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="branch-grid">
            {records.map((row) => (
              <article key={row.branchID} className="branch-grid-card">
                <div className="branch-grid-card-top">
                  <div className="branch-grid-icon" aria-hidden="true">
                    <Building2 size={18} />
                  </div>
                  <div className="branch-grid-actions">
                    {renderActiveButton(row)}
                    {renderEditButton(row)}
                  </div>
                </div>
                <div className="branch-grid-body">
                  <div className="branch-grid-code">{row.branchCode}</div>
                  <h3 className="branch-grid-name">{row.branchName}</h3>
                  <p className="branch-grid-meta">
                    <strong>Address:</strong> {formatAddress(row)}
                  </p>
                  <p className="branch-grid-meta">
                    <strong>Phone:</strong> {row.branchPhoneNumber || '—'}
                  </p>
                  <p className="branch-grid-meta">
                    <strong>Created By:</strong> {row.createdByName || '—'}
                  </p>
                  <p className="branch-grid-meta">
                    <strong>Updated By:</strong> {row.updatedByName || '—'}
                  </p>
                  {row.managerName ? (
                    <p className="branch-grid-meta">
                      <strong>Manager:</strong> {row.managerName}
                    </p>
                  ) : null}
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
