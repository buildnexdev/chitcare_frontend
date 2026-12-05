import { Download, Eye, Pencil, Plus, Power, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  PSO_STATUSES,
  psoApi,
  resolveUploadUrl,
  type PsoRecord,
} from '../../services/psoService';
import '../../styles/employee-list.css';

const LIST_PATH = '/chit-group/pso-information';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const statusBadgeClass = (status: string) => {
  switch (status) {
    case 'Approved':
      return 'text-bg-success';
    case 'Rejected':
      return 'text-bg-danger';
    case 'Expired':
      return 'text-bg-secondary';
    default:
      return 'text-bg-warning';
  }
};

export default function PsoPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<PsoRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    status: '',
    isActive: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await psoApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        psoStatus: applied.status || undefined,
        isActive: applied.isActive === '' ? undefined : applied.isActive,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load PSO records.'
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
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      groupId: filterGroupId,
      status: filterStatus,
      isActive: filterActive,
    });
  };

  const handleToggleActive = async (record: PsoRecord) => {
    const action = record.isActive ? 'Deactivate' : 'Activate';
    if (!window.confirm(`${action} PSO "${record.psoNumber}"?`)) return;
    try {
      await psoApi.toggleStatus(record.psoId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to update PSO status.'
      );
    }
  };

  const handleDownload = (record: PsoRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">PSO Information</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Prior Sanction Order records for chit groups
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="Add PSO"
            aria-label="Add PSO"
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
                placeholder="PSO number, group, registrar..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">All</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Chit Group</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All</option>
              {groups.map((group) => (
                <option key={group.groupId} value={String(group.groupId)}>
                  {group.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">PSO Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {PSO_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Active</label>
            <select
              className="form-select"
              value={filterActive}
              onChange={(event) => setFilterActive(event.target.value)}
            >
              <option value="">All</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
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
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>PSO Number</th>
                <th>PSO Date</th>
                <th>Group Name</th>
                <th>Branch</th>
                <th>Chit Value</th>
                <th>Tickets</th>
                <th>Registrar Office</th>
                <th>Validity</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    Loading PSO records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-muted py-4">
                    No PSO records found. Click + to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.psoId}>
                    <td className="fw-semibold">{record.psoNumber}</td>
                    <td>{formatDate(record.psoDate)}</td>
                    <td>{record.groupName || '-'}</td>
                    <td>{record.branchName || '-'}</td>
                    <td>{money(record.chitValue)}</td>
                    <td>{record.numberOfTickets}</td>
                    <td>{record.registrarOffice || '-'}</td>
                    <td>{formatDate(record.psoValidityDate)}</td>
                    <td>
                      <div className="d-flex flex-column gap-1">
                        <span className={`badge ${statusBadgeClass(record.psoStatus)}`}>
                          {record.psoStatus}
                        </span>
                        {!record.isActive && (
                          <span className="badge text-bg-secondary">Inactive</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/${record.psoId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/${record.psoId}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                        {record.documentFilePath ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Download Document"
                            onClick={() => handleDownload(record)}
                          >
                            <Download size={14} />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            record.isActive ? 'btn-outline-warning' : 'btn-outline-success'
                          }`}
                          title={record.isActive ? 'Deactivate' : 'Activate'}
                          onClick={() => void handleToggleActive(record)}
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
          Showing {records.length} of {total} PSO records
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
