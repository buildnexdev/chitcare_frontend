/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the standard narration list page for the standard narrations.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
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
import {
  standardNarrationApi,
  type StandardNarrationRecord,
} from '../../services/standardNarrationService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/standard-narrations';

/*
 * This function is used to define the isActive type.
*/
const isActive = (record: StandardNarrationRecord) =>
  String(record.status ?? '').toLowerCase() === 'active';

/*
 * This function is used to define the narrationLabel type.
*/
const narrationLabel = (record: StandardNarrationRecord) =>
  record.narrationTemplate.length > 60
    ? `${record.narrationTemplate.slice(0, 60)}…`
    : record.narrationTemplate;

/*
 * This function is used to define the StandardNarrationListPage type.
*/
export default function StandardNarrationListPage() {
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

  const [records, setRecords] = useState<StandardNarrationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ search: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<StandardNarrationRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StandardNarrationRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await standardNarrationApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        status: applied.status || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load standard narrations.'));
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
    setApplied({
      search: search.trim(),
      status,
    });
  };

  const runToggle = async () => {
    if (!pendingToggle) return;
    const record = pendingToggle;
    setBusyId(record.narrationId);
    try {
      if (isActive(record)) {
        await standardNarrationApi.deactivate(record.narrationId);
        notifySuccess('Standard narration deactivated.');
      } else {
        await standardNarrationApi.activate(record.narrationId);
        notifySuccess('Standard narration activated.');
      }
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        'Status update failed',
        getApiMessage(err, 'Unable to update standard narration status.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    const record = pendingDelete;
    setBusyId(record.narrationId);
    try {
      await standardNarrationApi.remove(record.narrationId);
      notifySuccess('Standard narration deleted.');
      setPendingDelete(null);
      if (records.length === 1 && page > 1) setPage(page - 1);
      else await loadRecords();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete standard narration.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <MessageSquareText size={18} />
            </span>
            <h2 className="cg-list-title">Standard Narrations</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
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
                  placeholder="Narration / account"
                  aria-label="Search standard narrations"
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
              onClick={() => navigate(`${LIST_PATH}/add`)}
            >
              <Plus size={16} />
              Add Standard Narration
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
                {canCancel ? <th className="is-center">Active</th> : null}
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Narration</th>
                <th>Account Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={7} className="cg-table-state">
                    <LoadingSpinner label="Loading standard narrations…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={7} className="cg-table-state">
                    No standard narrations found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.narrationId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${narrationLabel(record)}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.narrationId}/edit`)}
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
                        disabled={busyId === record.narrationId}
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
                        disabled={busyId === record.narrationId}
                        onClick={() => setPendingDelete(record)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <span className="mc-text-clip" title={record.narrationTemplate}>
                        {record.narrationTemplate}
                      </span>
                    </td>
                    <td>{record.accountName ?? '—'}</td>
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
        title={
          pendingToggle && isActive(pendingToggle)
            ? 'Deactivate Standard Narration'
            : 'Activate Standard Narration'
        }
        message={
          pendingToggle
            ? `${isActive(pendingToggle) ? 'Deactivate' : 'Activate'} standard narration "${narrationLabel(pendingToggle)}"?`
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
        title="Delete Standard Narration"
        message={
          pendingDelete
            ? `Delete standard narration "${narrationLabel(pendingDelete)}"? It will no longer be shown.`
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
