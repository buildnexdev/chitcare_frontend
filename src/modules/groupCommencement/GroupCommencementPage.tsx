/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group commencement page.
 */
import {
  Building2,
  CalendarClock,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileBadge,
  FileText,
  Flag,
  LayoutGrid,
  List,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner, notifyError } from '../../components/ui';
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
import '../../styles/list-views.css';

const LIST_PATH = '/chit-group/group-commencement';
const VIEW_MODE_KEY = 'group-commencement-list-view';

/*
 * This function is used to define the ViewMode type.
*/
type ViewMode = 'table' | 'grid';

/*
 * This function is used to define the readViewMode type.
*/
const readViewMode = (): ViewMode =>
  localStorage.getItem(VIEW_MODE_KEY) === 'grid' ? 'grid' : 'table';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

/*
 * This function is used to define the statusClass type.
*/
const statusClass = (status: string) => {
  const key = status.trim().toLowerCase();
  if (key === 'commenced' || key === 'approved') return 'is-active';
  if (key === 'pending') return 'is-pending';
  if (key === 'draft') return 'is-default';
  return 'is-default';
};

/*
 * This function is used to define the canEdit type.
*/
const canEdit = (status: string) => status !== 'Commenced';

/*
 * This function is used to define the GroupCommencementPage type.
*/
export default function GroupCommencementPage() {
  const navigate = useNavigate();

  const [records, setRecords] = useState<GroupCommencementRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };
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
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Flag size={18} />
            </span>
            <h2 className="cg-list-title">Group Commencement</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            <div className="lv-toggle" role="group" aria-label="Change view">
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'table' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'table'}
                title="Table view"
                onClick={() => changeViewMode('table')}
              >
                <List size={15} />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                onClick={() => changeViewMode('grid')}
              >
                <LayoutGrid size={15} />
                <span>Grid</span>
              </button>
            </div>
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

        {viewMode === 'grid' ? (
          <div className="lv-grid-wrap">
            {loading ? (
              <div className="lv-grid-state">
                <LoadingSpinner label="Loading commencement records…" size="sm" />
              </div>
            ) : records.length === 0 ? (
              <div className="lv-grid-state">
                No commencement records found for the selected filters.
              </div>
            ) : (
              <div className="lv-grid">
                {records.map((record) => (
                  <article key={record.commencementId} className="lv-card">
                    <header className="lv-card-head">
                      <div className="lv-card-avatar" aria-hidden="true">
                        <Flag size={18} />
                      </div>
                      <div className="lv-card-title-wrap">
                        <h3 className="lv-card-title">{record.commencementCode}</h3>
                        <span className="lv-card-sub">
                          {record.groupName || '—'}
                          {record.groupCode ? ` · ${record.groupCode}` : ''}
                        </span>
                      </div>
                      <span className={`enr-status ${statusClass(record.status)}`}>
                        {record.status}
                      </span>
                    </header>

                    <div className="lv-card-amount">
                      <span>Commencement</span>
                      <strong>{formatDate(record.commencementDate)}</strong>
                    </div>

                    <dl className="lv-card-meta">
                      <div>
                        <dt>
                          <CalendarClock size={13} /> First Auction
                        </dt>
                        <dd>{formatDate(record.firstAuctionDate)}</dd>
                      </div>
                      <div>
                        <dt>
                          <Users size={13} /> Enrolled
                        </dt>
                        <dd>{record.enrolledMembersCount}</dd>
                      </div>
                      <div>
                        <dt>
                          <FileBadge size={13} /> PSO
                        </dt>
                        <dd>{record.psoNumber || '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <PiggyBank size={13} /> FDR
                        </dt>
                        <dd>{record.fdrNumber || '—'}</dd>
                      </div>
                      <div className="lv-card-meta-wide">
                        <dt>
                          <Building2 size={13} /> Branch
                        </dt>
                        <dd>{record.branchName || '—'}</dd>
                      </div>
                    </dl>

                    <footer className="lv-card-actions">
                      <button
                        type="button"
                        className="lv-card-btn is-edit"
                        disabled={!canEdit(record.status)}
                        onClick={() => navigate(`${LIST_PATH}/${record.commencementId}/edit`)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="View"
                        onClick={() => navigate(`${LIST_PATH}/${record.commencementId}/view`)}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title={record.documentFilePath ? 'Preview document' : 'No document'}
                        disabled={!record.documentFilePath}
                        onClick={() => handlePreviewDocument(record)}
                      >
                        <FileText size={14} />
                      </button>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table enr-table lv-table">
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
                      <td className="is-nowrap">{formatDate(record.commencementDate)}</td>
                      <td className="is-nowrap">{formatDate(record.firstAuctionDate)}</td>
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
        )}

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
