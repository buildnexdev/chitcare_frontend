/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Staff Management list matched to the Chit Group Entry List.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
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
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { staffApi, type StaffListItem } from '../../services/staffService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/staff-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/staffpage';

const isActive = (record: StaffListItem) => String(record.status ?? '').toLowerCase() === 'active';

const yearRange = (offset: number) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

export default function StaffListPage() {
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

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [records, setRecords] = useState<StaffListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [joined, setJoined] = useState('');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({
    search: '',
    branchId: '',
    joined: '',
    customFrom: '',
    customTo: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<StaffListItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StaffListItem | null>(null);

  useEffect(() => {
    branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const range =
        applied.joined === 'current-year'
          ? yearRange(0)
          : applied.joined === 'last-year'
            ? yearRange(-1)
            : applied.joined === 'custom'
              ? { from: applied.customFrom || undefined, to: applied.customTo || undefined }
              : { from: undefined, to: undefined };
      const result = await staffApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        status: applied.status || undefined,
        joiningDateFrom: range.from,
        joiningDateTo: range.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load staff.'));
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = () => {
    if (joined === 'custom' && customFrom && customTo && customFrom > customTo) {
      notifyError('Invalid dates', 'From date cannot be after To date.');
      return;
    }
    setApplied({
      search: search.trim(),
      branchId,
      joined,
      customFrom,
      customTo,
      status,
    });
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const runToggle = async () => {
    if (!pendingToggle) return;
    setBusyId(pendingToggle.staffId);
    try {
      if (isActive(pendingToggle)) await staffApi.deactivate(pendingToggle.staffId);
      else await staffApi.activate(pendingToggle.staffId);
      notifySuccess(
        isActive(pendingToggle) ? 'Staff deactivated' : 'Staff activated',
        pendingToggle.staffName
      );
      setPendingToggle(null);
      await load();
    } catch (err: unknown) {
      notifyError('Status update failed', getApiMessage(err, 'Unable to update staff status.'));
    } finally {
      setBusyId(null);
    }
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.staffId);
    try {
      await staffApi.remove(pendingDelete.staffId);
      notifySuccess('Staff deleted', pendingDelete.staffName);
      setPendingDelete(null);
      await load();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete staff.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--staff">
      <section className="cg-list-panel">
        <header className={`cg-list-header${joined === 'custom' ? ' is-custom-date' : ''}`}>
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <UserRound size={18} />
            </span>
            <h2 className="cg-list-title">Staff Management</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>Branch</span>
              <select value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={branch.branchID}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </label>
            <label className="cg-filter-field">
              <span>Joined</span>
              <select
                value={joined}
                onChange={(event) => {
                  const next = event.target.value;
                  setJoined(next);
                  if (next !== 'custom') {
                    setCustomFrom('');
                    setCustomTo('');
                  }
                }}
              >
                <option value="">All Years</option>
                <option value="current-year">Current Year</option>
                <option value="last-year">Last Year</option>
                <option value="custom">Custom Date</option>
              </select>
            </label>
            {joined === 'custom' ? (
              <>
                <label className="cg-filter-field staff-date-field">
                  <span>From</span>
                  <input
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(event) => setCustomFrom(event.target.value)}
                    aria-label="Joined from"
                  />
                </label>
                <label className="cg-filter-field staff-date-field">
                  <span>To</span>
                  <input
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(event) => setCustomTo(event.target.value)}
                    aria-label="Joined to"
                  />
                </label>
              </>
            ) : null}
            <label className="cg-filter-field staff-status-field">
              <span>Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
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
                  placeholder="Name / code / phone"
                  aria-label="Search staff"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(`${LIST_PATH}/new`)}
            >
              <Plus size={16} />
              Add Staff
            </button>
            ) : null}
          </div>
        </header>

        {flash ? (
          <div className="alert alert-success py-2 px-3 mx-3 mt-2 mb-0 small" role="status">
            {flash}
          </div>
        ) : null}

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table enr-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th className="is-center">View</th>
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Active</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Staff</th>
                <th>S/O / D/O</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={11} className="cg-table-state">
                    <LoadingSpinner label="Loading staff…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={11} className="cg-table-state">
                    No staff found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.staffId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-view"
                        title="View"
                        aria-label={`View ${record.staffName}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.staffId}/view`)}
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
                        aria-label={`Edit ${record.staffName}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.staffId}/edit`)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canCancel ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className={`cg-action-btn ${isActive(record) ? 'is-close' : 'is-edit'}`}
                        title={isActive(record) ? 'Deactivate' : 'Activate'}
                        disabled={busyId === record.staffId}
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
                        className="cg-action-btn is-delete"
                        title="Delete"
                        disabled={busyId === record.staffId}
                        onClick={() => setPendingDelete(record)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <div className="enr-stack">
                        <span className="enr-stack-title">
                          {[record.namePrefix, record.staffName].filter(Boolean).join(' ')}
                        </span>
                        <span className="enr-stack-sub">{record.staffCode}</span>
                      </div>
                    </td>
                    <td>{record.fatherHusbandName || '—'}</td>
                    <td>{record.roleName || record.designation || '—'}</td>
                    <td>{record.branchName || '—'}</td>
                    <td>{record.mobile || '—'}</td>
                    <td>
                      <span className={`enr-status ${statusClass(record.status)}`}>
                        {record.status || '—'}
                      </span>
                    </td>
                  </tr>
                ))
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
        open={Boolean(pendingToggle)}
        title={pendingToggle && isActive(pendingToggle) ? 'Deactivate Staff' : 'Activate Staff'}
        message={
          pendingToggle
            ? `${isActive(pendingToggle) ? 'Deactivate' : 'Activate'} staff "${pendingToggle.staffName}"?`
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
        title="Delete Staff"
        message={pendingDelete ? `Delete staff "${pendingDelete.staffName}"?` : ''}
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
