import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  Power,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
} from '../../components/ui';
import { resolveBackNavigation } from '../../utils/backNavigation';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  PSO_STATUSES,
  psoApi,
  resolveUploadUrl,
  type PsoRecord,
} from '../../services/psoService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';

const LIST_PATH = '/chit-group/pso-information';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const statusClass = (status: string) => {
  const key = status.trim().toLowerCase();
  if (key === 'approved' || key === 'active') return 'is-active';
  if (key === 'rejected' || key === 'expired' || key === 'inactive') return 'is-inactive';
  if (key === 'pending') return 'is-pending';
  return 'is-default';
};

export default function PsoPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<PsoRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const [applied, setApplied] = useState({
    search: '',
    branchId: '',
    groupId: '',
    status: '',
    isActive: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<PsoRecord | null>(null);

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
    try {
      const result = await psoApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        psoStatus: applied.status || undefined,
        isActive: applied.isActive === '' ? undefined : applied.isActive,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load PSO records.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  const applyFilters = () => {
    setPage(1);
    setApplied({
      search: search.trim(),
      branchId: filterBranchId,
      groupId: filterGroupId,
      status: filterStatus,
      isActive: filterActive,
    });
  };

  const requestToggle = (record: PsoRecord) => {
    setPendingToggle(record);
  };

  const runToggle = async () => {
    if (!pendingToggle) return;
    setBusyId(pendingToggle.psoId);
    try {
      await psoApi.toggleStatus(pendingToggle.psoId);
      notifySuccess(
        pendingToggle.isActive ? 'PSO deactivated.' : 'PSO activated.'
      );
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Status update failed', getApiMessage(err, 'Unable to update PSO status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handlePreviewDocument = (record: PsoRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) {
      notifyError('No document', 'No PSO document is attached to this record.');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredGroups = filterBranchId
    ? groups.filter((group) => String(group.branchId) === filterBranchId)
    : groups;

  return (
    <div className="cg-list-page">
      <div className="cg-list-top">
        {nav?.backTo ? (
          <button
            type="button"
            className="cg-list-back"
            onClick={() => navigate(nav.backTo)}
          >
            ← Back to {nav.backLabel}
          </button>
        ) : null}
      </div>

      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <h2 className="cg-list-title">PSO Information</h2>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            <div className={`cg-list-search${searchOpen ? ' is-open' : ''}`}>
              <button
                type="button"
                className="cg-list-icon-btn"
                title="Search"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                <Search size={16} />
              </button>
              {searchOpen ? (
                <input
                  className="cg-list-search-input"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="PSO number / group / registrar"
                  aria-label="Search PSO records"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(`${LIST_PATH}/add`)}
            >
              <Plus size={16} />
              Add PSO
            </button>
          </div>
        </header>

        <div className="cg-list-filters">
          <label className="cg-filter-field">
            <span>Branch</span>
            <select
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterGroupId('');
              }}
            >
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Chit Group</span>
            <select
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All Groups</option>
              {filteredGroups.map((group) => (
                <option key={group.groupId} value={String(group.groupId)}>
                  {group.groupCode ? `${group.groupCode} — ` : ''}
                  {group.groupName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>PSO Status</span>
            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All Status</option>
              {PSO_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Active</span>
            <select
              value={filterActive}
              onChange={(event) => setFilterActive(event.target.value)}
            >
              <option value="">All</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </label>

          <div className="cg-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
              View
            </button>
          </div>
        </div>

        <div className="cg-table-wrap">
          <table className="cg-table enr-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th>PSO Number</th>
                <th>PSO Date</th>
                <th>Group</th>
                <th>Branch</th>
                <th className="is-end">Chit Value</th>
                <th className="is-center">Tickets</th>
                <th>Registrar</th>
                <th>Validity</th>
                <th>Status</th>
                <th className="is-center">View</th>
                <th className="is-center">Edit</th>
                <th className="is-center">Doc</th>
                <th className="is-center">Active</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} className="cg-table-state">
                    <LoadingSpinner label="Loading PSO records…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={14} className="cg-table-state">
                    No PSO records found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const serial = (safePage - 1) * pageSize + index + 1;
                  return (
                    <tr key={record.psoId}>
                      <td className="is-center">{serial}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.psoNumber}</span>
                          {!record.isActive ? (
                            <span className="enr-stack-sub">Inactive</span>
                          ) : null}
                        </div>
                      </td>
                      <td>{formatDate(record.psoDate)}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.groupName || '—'}
                          </span>
                          <span className="enr-stack-sub">{record.groupCode || '—'}</span>
                        </div>
                      </td>
                      <td>{record.branchName || '—'}</td>
                      <td className="is-end cg-amount">{money(record.chitValue)}</td>
                      <td className="is-center">{record.numberOfTickets}</td>
                      <td>{record.registrarOffice || '—'}</td>
                      <td>{formatDate(record.psoValidityDate)}</td>
                      <td>
                        <span className={`enr-status ${statusClass(record.psoStatus)}`}>
                          {record.psoStatus}
                        </span>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/${record.psoId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/${record.psoId}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-doc"
                          title={
                            record.documentFilePath
                              ? 'Preview document'
                              : 'No document'
                          }
                          disabled={!record.documentFilePath}
                          onClick={() => handlePreviewDocument(record)}
                        >
                          {record.documentFilePath ? (
                            <FileText size={14} />
                          ) : (
                            <Download size={14} />
                          )}
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className={`cg-action-btn ${
                            record.isActive ? 'is-close' : 'is-edit'
                          }`}
                          title={record.isActive ? 'Deactivate' : 'Activate'}
                          disabled={busyId === record.psoId}
                          onClick={() => requestToggle(record)}
                        >
                          <Power size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {from}-{to} of {total}
          </div>

          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                {[15, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <div className="cg-pager">
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage(1)}
                title="First page"
              >
                <ChevronFirst size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                title="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                title="Next page"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="cg-pager-btn"
                disabled={safePage >= totalPages || loading}
                onClick={() => setPage(totalPages)}
                title="Last page"
              >
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.isActive ? 'Deactivate PSO' : 'Activate PSO'}
        message={
          pendingToggle
            ? `${pendingToggle.isActive ? 'Deactivate' : 'Activate'} PSO "${pendingToggle.psoNumber}"?`
            : ''
        }
        confirmLabel={pendingToggle?.isActive ? 'Deactivate' : 'Activate'}
        danger={Boolean(pendingToggle?.isActive)}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingToggle(null);
        }}
        onConfirm={() => {
          void runToggle();
        }}
      />
    </div>
  );
}
