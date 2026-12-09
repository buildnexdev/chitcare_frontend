import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner, notifyError } from '../../components/ui';
import { resolveBackNavigation } from '../../utils/backNavigation';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  COMMENCEMENT_STATUSES,
  groupCommencementApi,
  resolveUploadUrl,
  type GroupCommencementRecord,
} from '../../services/groupCommencementService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';

const LIST_PATH = '/chit-group/group-commencement';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

const statusClass = (status: string) => {
  const key = status.trim().toLowerCase();
  if (key === 'commenced' || key === 'approved') return 'is-active';
  if (key === 'pending') return 'is-pending';
  if (key === 'draft') return 'is-default';
  return 'is-default';
};

const canEdit = (status: string) => status !== 'Commenced';

export default function GroupCommencementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<GroupCommencementRecord[]>([]);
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
  const [applied, setApplied] = useState({
    search: '',
    branchId: '',
    groupId: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);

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
      const result = await groupCommencementApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        status: applied.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError(
        'Unable to load',
        getApiMessage(err, 'Unable to load group commencement records.')
      );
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
    });
  };

  const handlePreviewDocument = (record: GroupCommencementRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) {
      notifyError('No document', 'No commencement document is attached to this record.');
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
            <h2 className="cg-list-title">Group Commencement</h2>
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
                  placeholder="Code / group / PSO / FDR"
                  aria-label="Search commencement records"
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
              Add Commencement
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
            <span>Status</span>
            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All Status</option>
              {COMMENCEMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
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
                <th>Code</th>
                <th>Chit Group</th>
                <th>Branch</th>
                <th>PSO / FDR</th>
                <th>Commencement</th>
                <th>First Auction</th>
                <th className="is-center">Enrolled</th>
                <th>Status</th>
                <th className="is-center">View</th>
                <th className="is-center">Edit</th>
                <th className="is-center">Doc</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="cg-table-state">
                    <LoadingSpinner label="Loading commencement records…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="cg-table-state">
                    No commencement records found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const serial = (safePage - 1) * pageSize + index + 1;
                  return (
                    <tr key={record.commencementId}>
                      <td className="is-center">{serial}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.commencementCode}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.groupName || '—'}
                          </span>
                          <span className="enr-stack-sub">
                            {record.groupCode || '—'}
                          </span>
                        </div>
                      </td>
                      <td>{record.branchName || '—'}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.psoNumber || '—'}
                          </span>
                          <span className="enr-stack-sub">
                            {record.fdrNumber || '—'}
                          </span>
                        </div>
                      </td>
                      <td>{formatDate(record.commencementDate)}</td>
                      <td>{formatDate(record.firstAuctionDate)}</td>
                      <td className="is-center">{record.enrolledMembersCount}</td>
                      <td>
                        <span className={`enr-status ${statusClass(record.status)}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          onClick={() =>
                            navigate(`${LIST_PATH}/${record.commencementId}/view`)
                          }
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          disabled={!canEdit(record.status)}
                          onClick={() =>
                            navigate(`${LIST_PATH}/${record.commencementId}/edit`)
                          }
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
                          <FileText size={14} />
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
    </div>
  );
}
