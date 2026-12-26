/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Suite file master list matched to the Chit Group Entry List.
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
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess, statusClass } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { useListPermissions } from '../../permissions/useListPermissions';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import '../../styles/legal-list.css';

export type SuiteFileColumn<T> = {
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
};

type SuiteFileListProps<T> = {
  icon: ReactNode;
  title: string;
  entityLabel: string;
  basePath: string;
  addLabel: string;
  searchPlaceholder: string;
  emptyText: string;
  filters: ReactNode;
  reloadKey: string;
  columns: SuiteFileColumn<T>[];
  load: (args: { page: number; pageSize: number; search: string }) => Promise<{ data: T[]; total: number }>;
  idOf: (row: T) => number;
  nameOf: (row: T) => string;
  statusOf: (row: T) => string;
  onApplyFilters: () => void;
  activate?: (id: number) => Promise<unknown>;
  deactivate?: (id: number) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
};

export function StackCell({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="enr-stack">
      <span className="enr-stack-title">{title}</span>
      {sub ? <span className="enr-stack-sub">{sub}</span> : null}
    </div>
  );
}

export default function SuiteFileList<T>({
  icon,
  title,
  entityLabel,
  basePath,
  addLabel,
  searchPlaceholder,
  emptyText,
  filters,
  reloadKey,
  columns,
  load,
  idOf,
  nameOf,
  statusOf,
  onApplyFilters,
  activate,
  deactivate,
  remove,
}: SuiteFileListProps<T>) {
  const navigate = useNavigate();
  const location = useLocation();
  const { canAdd, canEdit, canDelete, canCancel } = useListPermissions(basePath);
  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );
  const [records, setRecords] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<T | null>(null);
  const [pendingDelete, setPendingDelete] = useState<T | null>(null);

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
  }, [flash, location.pathname, navigate]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await load({ page, pageSize, search: appliedSearch });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, `Unable to load ${entityLabel}.`));
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, entityLabel, load, page, pageSize]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords, reloadKey]);

  useEffect(() => {
    setPage(1);
  }, [reloadKey]);

  const applyFilters = () => {
    onApplyFilters();
    setAppliedSearch(search.trim());
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const showToggle = Boolean(activate && deactivate) && canCancel;
  const showDelete = Boolean(remove) && canDelete;
  const isActive = (row: T) => statusOf(row).toLowerCase() === 'active';
  const actionCount = 1 + (canEdit ? 1 : 0) + (showToggle ? 1 : 0) + (showDelete ? 1 : 0);
  const colSpan = actionCount + 2 + columns.length;

  const runToggle = async () => {
    if (!pendingToggle || !activate || !deactivate) return;
    const id = idOf(pendingToggle);
    setBusyId(id);
    try {
      if (isActive(pendingToggle)) await deactivate(id);
      else await activate(id);
      notifySuccess(
        isActive(pendingToggle) ? `${title} deactivated` : `${title} activated`,
        nameOf(pendingToggle)
      );
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Status update failed', getApiMessage(err, `Unable to update ${entityLabel}.`));
    } finally {
      setBusyId(null);
    }
  };

  const runDelete = async () => {
    if (!pendingDelete || !remove) return;
    const id = idOf(pendingDelete);
    setBusyId(id);
    try {
      await remove(id);
      notifySuccess(`${entityLabel} deleted`, nameOf(pendingDelete));
      setPendingDelete(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, `Unable to delete ${entityLabel}.`));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups cg-list-page--master-chit cg-list-page--legal">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              {icon}
            </span>
            <h2 className="cg-list-title">{title}</h2>
            <span className="lv-head-sep" aria-hidden="true">
              |
            </span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            {filters}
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
                  placeholder={searchPlaceholder}
                  aria-label={`Search ${title}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
              <button type="button" className="cg-list-add-btn" onClick={() => navigate(`${basePath}/add`)}>
                <Plus size={16} />
                {addLabel}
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
                {showToggle ? <th className="is-center">Active</th> : null}
                {showDelete ? <th className="is-center">Delete</th> : null}
                {columns.map((column) => (
                  <th key={column.header} className={column.className}>
                    {column.header}
                  </th>
                ))}
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={colSpan} className="cg-table-state">
                    <LoadingSpinner label={`Loading ${title.toLowerCase()}…`} size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={colSpan} className="cg-table-state">
                    {emptyText}
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const id = idOf(record);
                  const name = nameOf(record);
                  return (
                    <tr key={id} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          aria-label={`View ${name}`}
                          onClick={() => navigate(`${basePath}/${id}/view`)}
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
                          aria-label={`Edit ${name}`}
                          onClick={() => navigate(`${basePath}/${id}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      ) : null}
                      {showToggle ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className={`cg-action-btn ${isActive(record) ? 'is-close' : 'is-edit'}`}
                            title={isActive(record) ? 'Deactivate' : 'Activate'}
                            disabled={busyId === id}
                            onClick={() => setPendingToggle(record)}
                          >
                            <Power size={14} />
                          </button>
                        </td>
                      ) : null}
                      {showDelete ? (
                        <td className="is-center">
                          <button
                            type="button"
                            className="cg-action-btn is-delete"
                            title="Delete"
                            disabled={busyId === id}
                            onClick={() => setPendingDelete(record)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      ) : null}
                      {columns.map((column) => (
                        <td key={column.header} className={column.className}>
                          {column.render(record)}
                        </td>
                      ))}
                      <td>
                        <span className={`enr-status ${statusClass(statusOf(record))}`}>
                          {statusOf(record) || '—'}
                        </span>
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
        open={Boolean(pendingToggle)}
        title={pendingToggle && isActive(pendingToggle) ? `Deactivate ${entityLabel}` : `Activate ${entityLabel}`}
        message={
          pendingToggle
            ? `${isActive(pendingToggle) ? 'Deactivate' : 'Activate'} ${entityLabel} "${nameOf(pendingToggle)}"?`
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
        title={`Delete ${entityLabel}`}
        message={pendingDelete ? `Delete ${entityLabel} "${nameOf(pendingDelete)}"?` : ''}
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
