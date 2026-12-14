/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the enrollment list page.
 */
import {
  Calendar,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Hash,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  groupSubscriberApi,
  paymentModeFromRecord,
  type GroupSubscriberRecord,
} from '../../services/groupSubscriberService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';

const ENTRY_PATH = '/masters/members/enrolment-entry';
const VIEW_MODE_KEY = 'enrollment-list-view';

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
 * This function is used to define the initials type.
*/
const initials = (name: string | null | undefined) =>
  (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '—';

/*
 * This function is used to define the yearRange type.
*/
const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the groupRunning type.
*/
const groupRunning = (groups: ChitGroupListRecord[], groupId: number) => {
  const group = groups.find((item) => item.groupId === groupId);
  return group?.groupStatus === 'Active';
};

/*
 * This function is used to define the statusClass type.
*/
const statusClass = (status: string) => {
  const key = status.trim().toLowerCase();
  if (key === 'active') return 'is-active';
  if (key === 'inactive' || key === 'withdrawn') return 'is-inactive';
  if (key === 'pending') return 'is-pending';
  return 'is-default';
};

/*
 * This function is used to define the EnrollmentListPage type.
*/
export default function EnrollmentListPage() {
  const navigate = useNavigate();

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [records, setRecords] = useState<GroupSubscriberRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<GroupSubscriberRecord | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    dateRange: 'current-year',
    search: '',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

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
      const dates = dateParams(applied.dateRange);
      const result = await groupSubscriberApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        enrollmentDateFrom: dates.from,
        enrollmentDateTo: dates.to,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      notifyError('Unable to load', apiErrorMessage(err, 'Unable to load enrollments.'));
      setRecords([]);
      setTotal(0);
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
      branchId: filterBranchId,
      groupId: filterGroupId,
      dateRange,
      search: search.trim(),
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: GroupSubscriberRecord) =>
    navigate(`${ENTRY_PATH}/${record.groupMemberId}/edit`);

  const requestDelete = (record: GroupSubscriberRecord) => {
    if (record.memberStatus === 'Withdrawn') {
      notifyWarning('Already withdrawn', 'This enrollment is already withdrawn.');
      return;
    }
    if (record.memberStatus === 'Active' && groupRunning(groups, record.groupId)) {
      notifyWarning(
        'Cannot withdraw',
        'Cannot withdraw an Active enrollment while the chit group is running.'
      );
      return;
    }
    if (record.memberStatus !== 'Pending' && record.memberStatus !== 'Active') {
      notifyWarning(
        'Not allowed',
        'Only Pending or Active enrollments can be withdrawn from this list.'
      );
      return;
    }
    setPendingDelete(record);
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      await groupSubscriberApi.withdraw(
        pendingDelete.groupMemberId,
        'Withdrawn from enrollment list'
      );
      notifySuccess('Enrollment withdrawn.');
      setPendingDelete(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Withdraw failed', apiErrorMessage(err, 'Unable to withdraw enrollment.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const underDev = (label: string) => () =>
    notifyWarning('Coming soon', `${label} is under development.`);

  const filteredGroups = filterBranchId
    ? groups.filter((group) => String(group.branchId) === filterBranchId)
    : groups;

  return (
    <div className="cg-list-page">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <ClipboardList size={18} />
            </span>
            <h2 className="cg-list-title">Active Enrollments List</h2>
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
                  placeholder="Subscriber name or code"
                  aria-label="Search enrollments"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <button type="button" className="cg-list-add-btn" onClick={openCreate}>
              <Plus size={16} />
              New Enrollment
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
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Groups</span>
            <select
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All Groups</option>
              {filteredGroups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupCode} — {group.groupName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Date Range</span>
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
              <option value="current-year">Current Year</option>
              <option value="last-year">Last Year</option>
              <option value="all">All Years</option>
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
                <LoadingSpinner label="Loading enrollments…" size="sm" />
              </div>
            ) : records.length === 0 ? (
              <div className="lv-grid-state">No enrollments found for the selected filters.</div>
            ) : (
              <div className="lv-grid">
                {records.map((row) => (
                  <article key={row.groupMemberId} className="lv-card">
                    <header className="lv-card-head">
                      <div className="lv-card-avatar" aria-hidden="true">
                        {initials(row.memberName)}
                      </div>
                      <div className="lv-card-title-wrap">
                        <h3 className="lv-card-title">{row.memberName ?? '—'}</h3>
                        <span className="lv-card-sub">{row.memberCode || '—'}</span>
                      </div>
                      <span className={`enr-status ${statusClass(row.memberStatus)}`}>
                        {row.memberStatus || '—'}
                      </span>
                    </header>

                    <div className="lv-card-amount">
                      <span>{row.groupCode || 'Group'}</span>
                      <strong>{row.groupName ?? row.groupCode ?? '—'}</strong>
                    </div>

                    <dl className="lv-card-meta">
                      <div>
                        <dt>
                          <Hash size={13} /> Ticket
                        </dt>
                        <dd>{row.ticketNumber ?? '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <Wallet size={13} /> Pymt Type
                        </dt>
                        <dd>{paymentModeFromRecord(row)}</dd>
                      </div>
                      <div>
                        <dt>
                          <Calendar size={13} /> Enrol Date
                        </dt>
                        <dd>{formatDate(row.enrollmentDate)}</dd>
                      </div>
                      <div>
                        <dt>
                          <UserRound size={13} /> Agent
                        </dt>
                        <dd>{row.agentName ?? '—'}</dd>
                      </div>
                    </dl>

                    <footer className="lv-card-actions">
                      <button
                        type="button"
                        className="lv-card-btn is-edit"
                        onClick={() => openEdit(row)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="Adj.Ins"
                        onClick={underDev('Adj.Ins')}
                      >
                        Adj
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="FORM-B"
                        onClick={underDev('FORM-B')}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn is-delete"
                        title="Delete"
                        disabled={deleteBusy}
                        onClick={() => requestDelete(row)}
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
          <table className="cg-table enr-table lv-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th>Group</th>
                <th className="is-center">Tkt</th>
                <th>Subscriber</th>
                <th>Pymt Type</th>
                <th>Enrol Date</th>
                <th>Collection Agent</th>
                <th>Status</th>
                <th className="is-center">Edit</th>
                <th className="is-center">Adj.Ins</th>
                <th className="is-center">FORM-B</th>
                <th className="is-center">Delete</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="cg-table-state">
                    <LoadingSpinner label="Loading enrollments…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="cg-table-state">
                    No enrollments found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => {
                  const serial = (safePage - 1) * pageSize + index + 1;
                  return (
                    <tr key={row.groupMemberId}>
                      <td className="is-center">{serial}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {row.groupName ?? row.groupCode ?? '—'}
                          </span>
                          <span className="enr-stack-sub">{row.groupCode || '—'}</span>
                        </div>
                      </td>
                      <td className="is-center">{row.ticketNumber ?? '—'}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{row.memberName ?? '—'}</span>
                          <span className="enr-stack-sub">{row.memberCode || '—'}</span>
                        </div>
                      </td>
                      <td>{paymentModeFromRecord(row)}</td>
                      <td>{formatDate(row.enrollmentDate)}</td>
                      <td>{row.agentName ?? '—'}</td>
                      <td>
                        <span className={`enr-status ${statusClass(row.memberStatus)}`}>
                          {row.memberStatus || '—'}
                        </span>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          onClick={() => openEdit(row)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-adj"
                          title="Adj.Ins"
                          onClick={underDev('Adj.Ins')}
                        >
                          Adj
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-form"
                          title="FORM-B"
                          onClick={underDev('FORM-B')}
                        >
                          B
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-delete"
                          title="Delete"
                          disabled={deleteBusy}
                          onClick={() => requestDelete(row)}
                        >
                          <Trash2 size={14} />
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

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Withdraw enrollment"
        message={
          pendingDelete
            ? `Withdraw enrollment for "${pendingDelete.memberName ?? 'subscriber'}"?`
            : ''
        }
        confirmLabel="Delete"
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setPendingDelete(null);
        }}
        onConfirm={() => {
          void runDelete();
        }}
      />
    </div>
  );
}
