/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description TR Book Register list matched to Staff Management.
 */
import {
  BookMarked,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess, statusClass } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { staffTrBookEntryApi, type StaffTRBookEntryRecord } from '../../services/staffTrBookService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/tr-book-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/tr-book-entries';

export default function TRBookEntryListPage() {
  const { canAdd, canEdit, canDelete } = useListPermissions(LIST_PATH);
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
  }, [flash, location.pathname, navigate]);

  const [records, setRecords] = useState<StaffTRBookEntryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookSeries, setBookSeries] = useState('');
  const [issue, setIssue] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ search: '', bookSeries: '', issue: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StaffTRBookEntryRecord | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await staffTrBookEntryApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        bookSeries: applied.bookSeries || undefined,
        issue: applied.issue || undefined,
        status: applied.status || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load TR books.'));
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = () => {
    setApplied({
      search: search.trim(),
      bookSeries: bookSeries.trim(),
      issue,
      status,
    });
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const runDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.entryId);
    try {
      await staffTrBookEntryApi.remove(pendingDelete.entryId);
      notifySuccess('TR book deleted', `${pendingDelete.bookSeries} / Book ${pendingDelete.bookNo}`);
      setPendingDelete(null);
      await load();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete TR book.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--trbook">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <BookMarked size={18} />
            </span>
            <h2 className="cg-list-title">TR Book Register</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>Series</span>
              <input
                value={bookSeries}
                onChange={(event) => setBookSeries(event.target.value)}
                placeholder="Book series"
                aria-label="Book series"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </label>
            <label className="cg-filter-field">
              <span>Issue</span>
              <select value={issue} onChange={(event) => setIssue(event.target.value)}>
                <option value="">All</option>
                <option value="available">Available</option>
                <option value="issued">Issued</option>
              </select>
            </label>
            <label className="cg-filter-field">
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
                  placeholder="Series / book no"
                  aria-label="Search TR books"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={() => navigate(`${LIST_PATH}/new`)}>
              <Plus size={16} />
              Register TR Book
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
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Book Series</th>
                <th className="is-center">Book No</th>
                <th className="is-center">Receipt From</th>
                <th className="is-center">Receipt To</th>
                <th className="is-center">Leaves</th>
                <th>Issue</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={10} className="cg-table-state">
                    <LoadingSpinner label="Loading TR books…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={10} className="cg-table-state">
                    No TR books found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.entryId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${record.bookSeries} book ${record.bookNo}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.entryId}/edit`)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canDelete ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-delete"
                        title={record.isIssued ? 'Issued book cannot be deleted' : 'Delete'}
                        disabled={busyId === record.entryId || Boolean(record.isIssued)}
                        onClick={() => setPendingDelete(record)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>{record.bookSeries}</td>
                    <td className="is-center">{record.bookNo}</td>
                    <td className="is-center">{record.fromNo}</td>
                    <td className="is-center">{record.toNo}</td>
                    <td className="is-center">{record.toNo - record.fromNo + 1}</td>
                    <td>
                      <span className={`enr-status ${record.isIssued ? 'is-pending' : statusClass('Active')}`}>
                        {record.isIssued ? 'Issued' : 'Available'}
                      </span>
                    </td>
                    <td>
                      <span className={`enr-status ${statusClass(record.status)}`}>{record.status || '—'}</span>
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
              <button type="button" className="cg-pager-btn" disabled={safePage <= 1 || loading} onClick={() => setPage(1)} title="First page">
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
        title="Delete TR Book"
        message={
          pendingDelete
            ? `Delete TR book "${pendingDelete.bookSeries} / Book ${pendingDelete.bookNo}"?`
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
