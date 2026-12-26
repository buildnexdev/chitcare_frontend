/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member page for the members.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers3,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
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
import { memberApi, type MemberListRecord } from '../../services/memberService';
import '../../styles/chit-group-list.css';
import '../../styles/member-list.css';
import '../../styles/list-views.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/member-management';
const ENTRY_PATH = '/masters/member-management/add';

/*
 * This function is used to define the StatusFilter type.
*/
type StatusFilter = 'all' | 'Active' | 'Inactive';

/*
 * This function is used to define the DateRangeKey type.
*/
type DateRangeKey = 'current-year' | 'last-year' | 'this-month' | 'all' | 'custom';

/*
 * This function is used to define the ConfirmState type.
*/
type ConfirmState =
  | { type: 'activate' | 'deactivate' | 'delete'; record: MemberListRecord }
  | null;

/*
 * This function is used to define the yearRange type.
*/
const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

/*
 * This function is used to define the monthRange type.
*/
const monthRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${String(lastDay).padStart(2, '0')}`,
  };
};

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) =>
  ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
    ?.message ??
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
  fallback;

/*
 * This function is used to define the displayRelation type.
*/
const displayRelation = (record: MemberListRecord) => record.fatherHusbandName?.trim() || '—';

/*
 * This function is used to define the MemberPage type.
*/
export default function MemberPage() {
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(LIST_PATH, ENTRY_PATH);
  const navigate = useNavigate();

  const [records, setRecords] = useState<MemberListRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ active: 0, inactive: 0 });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    status: 'all' as StatusFilter,
    dateRange: 'all' as DateRangeKey,
    customFrom: '',
    customTo: '',
    search: '',
  });

  const dateParams = (range: DateRangeKey, from?: string, to?: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'last-year') return yearRange(-1);
    if (range === 'this-month') return monthRange();
    if (range === 'custom') return { from: from || undefined, to: to || undefined };
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const dates = dateParams(applied.dateRange, applied.customFrom, applied.customTo);
      const baseFilters = {
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        registrationDateFrom: dates.from,
        registrationDateTo: dates.to,
      };
      const countFor = (status: 'Active' | 'Inactive') =>
        memberApi
          .list({ ...baseFilters, status, page: 1, pageSize: 1 })
          .then((res) => res.total)
          .catch(() => 0);
      const [result, activeTotal, inactiveTotal] = await Promise.all([
        memberApi.list({
          ...baseFilters,
          page,
          pageSize,
          status: applied.status === 'all' ? undefined : applied.status,
        }),
        countFor('Active'),
        countFor('Inactive'),
      ]);
      setRecords(result.data);
      setTotal(result.total);
      setCounts({ active: activeTotal, inactive: inactiveTotal });
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', apiErrorMessage(err, 'Unable to load members.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, applied]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    void (async () => {
      try {
        const result = await branchApi.list({ page: 1, pageSize: 200 });
        setBranches(result.data);
      } catch {
        setBranches([]);
      }
    })();
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  const listTitle =
    applied.status === 'Active'
      ? 'Active Members List'
      : applied.status === 'Inactive'
        ? 'Inactive Members List'
        : 'Members Registration List';

  const applyFilters = () => {
    if (search.trim().length > 80) {
      notifyWarning('Validation', 'Search text must be 80 characters or less.');
      return;
    }
    if (dateRange === 'custom' && customFrom && customTo && customFrom > customTo) {
      notifyWarning('Validation', 'From date cannot be after To date.');
      return;
    }
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      status: filterStatus,
      dateRange,
      customFrom,
      customTo,
      search: search.trim(),
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: MemberListRecord) =>
    navigate(`${LIST_PATH}/${record.memberId}/edit`);
  const openView = (record: MemberListRecord) =>
    navigate(`${LIST_PATH}/${record.memberId}/view`);

  const handleGroups = (record: MemberListRecord) => {
    if (record.chitGroups > 0) {
      navigate('/chit-group/group-subscribers', {
        state: { memberId: record.memberId, memberName: record.memberName },
      });
      return;
    }
    notifyWarning('No groups', `${record.memberName} is not enrolled in any chit group yet.`);
  };

  const requestDelete = (record: MemberListRecord) => {
    if (record.chitGroups > 0) {
      notifyWarning(
        'Cannot delete',
        `${record.memberName} is enrolled in chit groups. Deactivate instead.`
      );
      return;
    }
    setConfirm({ type: 'delete', record });
  };

  const changeStatus = async (record: MemberListRecord, nextStatus: string) => {
    if (record.status === nextStatus) return;
    if (nextStatus === 'Active') {
      setConfirm({ type: 'activate', record });
      return;
    }
    if (nextStatus === 'Inactive') {
      setConfirm({ type: 'deactivate', record });
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const { type, record } = confirm;
    setBusyId(record.memberId);
    try {
      if (type === 'activate') {
        await memberApi.activate(record.memberId);
        notifySuccess('Member activated.');
      } else if (type === 'deactivate') {
        await memberApi.deactivate(record.memberId);
        notifySuccess('Member deactivated.');
      } else {
        await memberApi.remove(record.memberId);
        notifySuccess('Member deleted.');
      }
      setConfirm(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        type === 'delete' ? 'Delete failed' : 'Status update failed',
        apiErrorMessage(
          err,
          type === 'delete' ? 'Unable to delete member.' : 'Unable to update member status.'
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--members">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <Users size={18} />
            </span>
            <h2 className="cg-list-title">{listTitle}</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {counts.active + counts.inactive}</span>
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
                <option key={branch.branchID} value={branch.branchID}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Status</span>
            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value as StatusFilter)}
            >
              <option value="all">All Members</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Date Range</span>
            <select
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as DateRangeKey)}
            >
              <option value="all">All Years</option>
              <option value="this-month">This Month</option>
              <option value="current-year">Current Year</option>
              <option value="last-year">Last Year</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </label>

          {dateRange === 'custom' ? (
            <>
              <label className="cg-filter-field">
                <span>From Date</span>
                <input
                  type="date"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </label>
              <label className="cg-filter-field">
                <span>To Date</span>
                <input
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </label>
            </>
          ) : null}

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
                  placeholder="Name / mobile"
                  aria-label="Search members"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={openCreate}>
              <Plus size={16} />
              Add Member
            </button>
            ) : null}
          </div>
        </header>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table mm-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  {canEdit ? <th className="is-center">Edit</th> : null}
                <th className="is-center">View</th>
                <th className="is-center">Group</th>
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Name</th>
                <th>Member Code</th>
                <th>S/O - D/O</th>
                <th>Place</th>
                <th>Phone</th>
                <th className="is-center">Groups</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={12} className="cg-table-state">
                    <LoadingSpinner label="Loading members…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={12} className="cg-table-state">
                    No members found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => {
                  const active = row.status === 'Active';
                  return (
                    <tr key={row.memberId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      {canEdit ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          aria-label={`Edit ${row.memberName}`}
                          onClick={() => openEdit(row)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          aria-label={`View ${row.memberName}`}
                          onClick={() => openView(row)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-groups"
                          title="Group"
                          aria-label={`Groups for ${row.memberName}`}
                          onClick={() => handleGroups(row)}
                        >
                          <Layers3 size={14} />
                        </button>
                      </td>
                      {canDelete ? (
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-delete"
                          title={
                            row.chitGroups > 0
                              ? 'Members in groups cannot be deleted'
                              : 'Delete'
                          }
                          aria-label={`Delete ${row.memberName}`}
                          disabled={busyId === row.memberId}
                          onClick={() => requestDelete(row)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                      ) : null}
                      <td>
                        <span className="cg-group-name">{row.memberName}</span>
                      </td>
                      <td>{row.memberCode || '—'}</td>
                      <td>{displayRelation(row)}</td>
                      <td>{row.place?.trim() || '—'}</td>
                      <td>{row.mobileNumber || '—'}</td>
                      <td className="is-center">{row.chitGroups}</td>
                      <td>
                        <select
                          className={`mm-status-select${active ? ' is-active' : ' is-inactive'}`}
                          value={row.status}
                          disabled={busyId === row.memberId || !canCancel}
                          onChange={(event) => {
                            void changeStatus(row, event.target.value);
                          }}
                          aria-label={`Change status for ${row.memberName}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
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
        open={Boolean(confirm)}
        title={
          confirm?.type === 'activate'
            ? 'Activate member'
            : confirm?.type === 'deactivate'
              ? 'Deactivate member'
              : 'Delete member'
        }
        message={
          confirm
            ? confirm.type === 'activate'
              ? `Activate member "${confirm.record.memberName}"?`
              : confirm.type === 'deactivate'
                ? `Deactivate member "${confirm.record.memberName}"?`
                : `Delete "${confirm.record.memberName}"? This cannot be undone.`
            : ''
        }
        confirmLabel={
          confirm?.type === 'activate'
            ? 'Activate'
            : confirm?.type === 'deactivate'
              ? 'Deactivate'
              : 'Delete'
        }
        danger={confirm?.type === 'deactivate' || confirm?.type === 'delete'}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setConfirm(null);
        }}
        onConfirm={() => {
          void runConfirm();
        }}
      />
    </div>
  );
}
