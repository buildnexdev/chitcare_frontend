import { Eye, Pencil, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  COMMENCEMENT_STATUSES,
  groupCommencementApi,
  type GroupCommencementRecord,
} from '../../services/groupCommencementService';
import '../../styles/employee-list.css';

const LIST_PATH = '/chit-group/group-commencement';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

const statusBadgeClass = (status: string) => {
  switch (status) {
    case 'Commenced':
      return 'text-bg-success';
    case 'Approved':
      return 'text-bg-primary';
    case 'Pending':
      return 'text-bg-warning';
    default:
      return 'text-bg-secondary';
  }
};

export default function GroupCommencementPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<GroupCommencementRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    status: '',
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
      const result = await groupCommencementApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        status: applied.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load group commencement records.'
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
    });
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Group Commencement</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Verify PSO/FDR and commence chit groups
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="Add Group Commencement"
            aria-label="Add Group Commencement"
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
                placeholder="Code, group, PSO, FDR..."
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
          <div className="col-md-3">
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
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {COMMENCEMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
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
                <th>Commencement Code</th>
                <th>Group Code</th>
                <th>Group Name</th>
                <th>Branch</th>
                <th>PSO Number</th>
                <th>FDR Number</th>
                <th>Commencement Date</th>
                <th>First Auction</th>
                <th>Enrolled</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No group commencement records found. Click + to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.commencementId}>
                    <td className="fw-semibold">{record.commencementCode}</td>
                    <td>{record.groupCode || '-'}</td>
                    <td>{record.groupName || '-'}</td>
                    <td>{record.branchName || '-'}</td>
                    <td>{record.psoNumber || '-'}</td>
                    <td>{record.fdrNumber || '-'}</td>
                    <td>{formatDate(record.commencementDate)}</td>
                    <td>{formatDate(record.firstAuctionDate)}</td>
                    <td>{record.enrolledMembersCount}</td>
                    <td>
                      <span className={`badge ${statusBadgeClass(record.status)}`}>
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
                            navigate(`${LIST_PATH}/${record.commencementId}/view`)
                          }
                        >
                          <Eye size={14} />
                        </button>
                        {record.status !== 'Commenced' ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            title="Edit"
                            onClick={() =>
                              navigate(`${LIST_PATH}/${record.commencementId}/edit`)
                            }
                          >
                            <Pencil size={14} />
                          </button>
                        ) : null}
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
          Showing {records.length} of {total} commencement records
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
