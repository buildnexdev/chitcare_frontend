/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent list page for the agents.
 */
import {
  BadgeCheck,
  Building2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  IndianRupee,
  LayoutGrid,
  Link2,
  List,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  Handshake,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
  statusClass,
} from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { getApiMessage } from '../../services/apiEnvelope';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/agent-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/agent-management';
const VIEW_MODE_KEY = 'agent-list-view';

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
 * This function is used to define the yearRange type.
*/
const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

/*
 * This function is used to define the dateParams type.
*/
const dateParams = (range: string) => {
  if (range === 'current-year') return yearRange(0);
  if (range === 'last-year') return yearRange(-1);
  return { from: undefined as string | undefined, to: undefined as string | undefined };
};

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the statusClass type.
*/

/*
 * This function is used to define the isActive type.
*/
const isActive = (record: AgentListRecord) =>
  String(record.agentStatus).toLowerCase() === 'active';

/*
 * This function is used to define the initials type.
*/
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

/*
 * This function is used to define the AgentListPage type.
*/
export default function AgentListPage() {
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(LIST_PATH);
  const navigate = useNavigate();
  const location = useLocation();
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  const [records, setRecords] = useState<AgentListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);
  const [filterBranchId, setFilterBranchId] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [applied, setApplied] = useState({ search: '', branchId: '', dateRange: 'all' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<AgentListRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AgentListRecord | null>(null);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await agentApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        joiningDateFrom: dates.from,
        joiningDateTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load agents.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  const applyFilters = () => {
    setPage(1);
    setApplied({ search: search.trim(), branchId: filterBranchId, dateRange });
  };

  const runToggle = async () => {
    if (!pendingToggle) return;
    const record = pendingToggle;
    setBusyId(record.agentId);
    try {
      if (isActive(record)) {
        await agentApi.deactivate(record.agentId);
        notifySuccess('Agent deactivated.');
      } else {
        await agentApi.activate(record.agentId);
        notifySuccess('Agent activated.');
      }
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Status update failed', getApiMessage(err, 'Unable to update agent status.'));
    } finally {
      setBusyId(null);
    }
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    const record = pendingDelete;
    setBusyId(record.agentId);
    try {
      await agentApi.remove(record.agentId);
      notifySuccess('Agent deleted.');
      setPendingDelete(null);
      if (records.length === 1 && page > 1) setPage(page - 1);
      else await loadRecords();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete agent.'));
    } finally {
      setBusyId(null);
    }
  };

  const showGroups = async (record: AgentListRecord) => {
    try {
      const detail = await agentApi.get(record.agentId);
      const names = (detail.chitGroups ?? [])
        .map((item) => `${item.groupCode ?? item.groupId} — ${item.groupName ?? 'Group'}`)
        .join('\n');
      window.alert(
        names
          ? `Groups linked to ${record.agentName}:\n\n${names}`
          : `${record.agentName} has no linked groups yet.`
      );
    } catch (err: unknown) {
      notifyError('Unable to load', getApiMessage(err, 'Unable to load agent groups.'));
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--agents">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Handshake size={18} />
            </span>
            <h2 className="cg-list-title">Agents Registration</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>Branch</span>
              <select
                value={filterBranchId}
                onChange={(event) => setFilterBranchId(event.target.value)}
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
              <span>Joined</span>
              <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
                <option value="all">All Years</option>
                <option value="current-year">Current Year</option>
                <option value="last-year">Last Year</option>
              </select>
            </label>

            <div className="cg-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
                View
              </button>
            </div>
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
                  placeholder="Name / code / mobile"
                  aria-label="Search agents"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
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
            {canAdd ? (
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(`${LIST_PATH}/add`)}
            >
              <Plus size={16} />
              Add Agent
            </button>
            ) : null}
          </div>
        </header>

        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        {viewMode === 'grid' ? (
          <div className="lv-grid-wrap">
            {loading ? (
              <div className="lv-grid-state">
                <LoadingSpinner label="Loading agents…" size="sm" />
              </div>
            ) : records.length === 0 ? (
              <div className="lv-grid-state">No agents found for the selected filters.</div>
            ) : (
              <div className="lv-grid">
                {records.map((record) => (
                  <article key={record.agentId} className="lv-card">
                    <header className="lv-card-head">
                      <div className="lv-card-avatar" aria-hidden="true">
                        {initials(record.agentName)}
                      </div>
                      <div className="lv-card-title-wrap">
                        <h3 className="lv-card-title">{record.agentName}</h3>
                        <span className="lv-card-sub">
                          {record.agentCode}
                          {record.agentType ? ` · ${record.agentType}` : ''}
                        </span>
                      </div>
                      <span className={`enr-status ${statusClass(record.agentStatus)}`}>
                        {record.agentStatus}
                      </span>
                    </header>

                    <div className="lv-card-amount">
                      <span>Collection Amount</span>
                      <strong>{money(record.collectionAmount)}</strong>
                    </div>

                    <dl className="lv-card-meta">
                      <div>
                        <dt>
                          <Phone size={13} /> Mobile
                        </dt>
                        <dd>{record.mobileNumber || '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <UserRound size={13} /> S/O · D/O
                        </dt>
                        <dd>{record.fatherHusbandName || '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <BadgeCheck size={13} /> KYC
                        </dt>
                        <dd>
                          <span className={`enr-status ${statusClass(record.kycStatus)}`}>
                            {record.kycStatus || '—'}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <Link2 size={13} /> Business
                        </dt>
                        <dd>
                          {record.activeChitGroups} groups · {record.totalMembers} members
                        </dd>
                      </div>
                      <div>
                        <dt>
                          <Building2 size={13} /> Branch
                        </dt>
                        <dd>{record.branchName || '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <MapPin size={13} /> Place
                        </dt>
                        <dd>{record.place || '—'}</dd>
                      </div>
                    </dl>

                    <footer className="lv-card-actions">
                      <button
                        type="button"
                        className="lv-card-btn is-edit"
                        onClick={() => navigate(`${LIST_PATH}/${record.agentId}/edit`)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="View"
                        onClick={() => navigate(`${LIST_PATH}/${record.agentId}/view`)}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="Linked groups"
                        onClick={() => void showGroups(record)}
                      >
                        <Link2 size={14} />
                      </button>
                      <button
                        type="button"
                        className={`lv-card-btn ${isActive(record) ? 'is-close' : 'is-approve'}`}
                        title={isActive(record) ? 'Deactivate' : 'Activate'}
                        disabled={busyId === record.agentId}
                        onClick={() => setPendingToggle(record)}
                      >
                        <Power size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn is-close"
                        title="Delete"
                        disabled={busyId === record.agentId}
                        onClick={() => setPendingDelete(record)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="cg-table-wrap lv-table-wrap">
            <table className="cg-table cg-table--legacy lv-table enr-table">
              <thead>
                <tr>
                <th className="is-center">S.No</th>
                  <th className="is-center">View</th>
                  {canEdit ? <th className="is-center">Edit</th> : null}
                  <th className="is-center">Groups</th>
                  {canCancel ? <th className="is-center">Active</th> : null}
                  {canDelete ? <th className="is-center">Delete</th> : null}
                  <th>Agent</th>
                  <th>S/O · D/O</th>
                  <th>Mobile</th>
                  <th>Branch / Place</th>
                  <th>Type</th>
                  <th>KYC</th>
                  <th className="is-center">Members</th>
                  <th className="is-end">Collection</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr className="cg-table-msg-row">
                    <td colSpan={15} className="cg-table-state">
                      <LoadingSpinner label="Loading agents…" size="sm" />
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr className="cg-table-msg-row">
                    <td colSpan={15} className="cg-table-state">
                      No agents found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  records.map((record, index) => (
                    <tr key={record.agentId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          aria-label={`View ${record.agentName}`}
                          onClick={() => navigate(`${LIST_PATH}/${record.agentId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      {canEdit ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          aria-label={`Edit ${record.agentName}`}
                          onClick={() => navigate(`${LIST_PATH}/${record.agentId}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-doc"
                          title="Linked groups"
                          aria-label={`Linked groups for ${record.agentName}`}
                          onClick={() => void showGroups(record)}
                        >
                          <Link2 size={14} />
                        </button>
                      </td>
                      {canCancel ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className={`cg-action-btn ${isActive(record) ? 'is-close' : 'is-edit'}`}
                          title={isActive(record) ? 'Deactivate' : 'Activate'}
                          disabled={busyId === record.agentId}
                          onClick={() => setPendingToggle(record)}
                        >
                          <Power size={14} />
                        </button>
                      </td>
                      ) : null}
                      {canDelete ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-close"
                          title="Delete"
                          disabled={busyId === record.agentId}
                          onClick={() => setPendingDelete(record)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.agentName}</span>
                          <span className="enr-stack-sub">{record.agentCode}</span>
                        </div>
                      </td>
                      <td>{record.fatherHusbandName || '—'}</td>
                      <td className="is-nowrap">{record.mobileNumber || '—'}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.branchName || '—'}</span>
                          <span className="enr-stack-sub">{record.place || '—'}</span>
                        </div>
                      </td>
                      <td>{record.agentType || '—'}</td>
                      <td>
                        <span className={`enr-status ${statusClass(record.kycStatus)}`}>
                          {record.kycStatus || '—'}
                        </span>
                      </td>
                      <td className="is-center">{record.totalMembers ?? 0}</td>
                      <td className="is-end cg-amount">
                        <span className="d-inline-flex align-items-center">
                          <IndianRupee size={12} />
                          {(record.collectionAmount ?? 0).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td>
                        <span className={`enr-status ${statusClass(record.agentStatus)}`}>
                          {record.agentStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing Page {safePage} of {totalPages} Pages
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
                {[10, 25, 50, 100].map((size) => (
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
        title={pendingToggle && isActive(pendingToggle) ? 'Deactivate Agent' : 'Activate Agent'}
        message={
          pendingToggle
            ? `${isActive(pendingToggle) ? 'Deactivate' : 'Activate'} agent "${pendingToggle.agentName}"?`
            : ''
        }
        confirmLabel={pendingToggle && isActive(pendingToggle) ? 'Deactivate' : 'Activate'}
        danger={Boolean(pendingToggle && isActive(pendingToggle))}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingToggle(null);
        }}
        onConfirm={() => {
          void runToggle();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Agent"
        message={
          pendingDelete
            ? `Delete agent "${pendingDelete.agentName}" (${pendingDelete.agentCode})? It will no longer be shown.`
            : ''
        }
        confirmLabel="Delete"
        danger
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingDelete(null);
        }}
        onConfirm={() => {
          void runDelete();
        }}
      />
    </div>
  );
}
