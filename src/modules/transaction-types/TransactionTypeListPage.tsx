/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the transaction type list page for the transaction types.
 */
import {
  ArrowLeftRight,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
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
  transactionTypeApi,
  type TransactionTypeRecord,
} from '../../services/transactionTypeService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';
import '../../styles/master-crud.css';
import '../../styles/master-chit-list.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/masters/transaction-types';

/*
 * This function is used to define the isActive type.
*/
const isActive = (record: TransactionTypeRecord) =>
  String(record.status ?? '').toLowerCase() === 'active';

/*
 * This function is used to define the canToggle type.
*/
const canToggle = (record: TransactionTypeRecord) =>
  !(record.isSystemType && record.status === 'Active');

/*
 * This function is used to define the TransactionTypeListPage type.
*/
export default function TransactionTypeListPage() {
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

  const [records, setRecords] = useState<TransactionTypeRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({ search: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<TransactionTypeRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TransactionTypeRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await transactionTypeApi.list({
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
      notifyError('Unable to load', getApiMessage(err, 'Unable to load transaction types.'));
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
    setBusyId(record.transactionTypeId);
    try {
      if (isActive(record)) {
        await transactionTypeApi.deactivate(record.transactionTypeId);
        notifySuccess('Transaction type deactivated.');
      } else {
        await transactionTypeApi.activate(record.transactionTypeId);
        notifySuccess('Transaction type activated.');
      }
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        'Status update failed',
        getApiMessage(err, 'Unable to update transaction type status.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    const record = pendingDelete;
    setBusyId(record.transactionTypeId);
    try {
      await transactionTypeApi.remove(record.transactionTypeId);
      notifySuccess('Transaction type deleted.');
      setPendingDelete(null);
      if (records.length === 1 && page > 1) setPage(page - 1);
      else await loadRecords();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete transaction type.'));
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
              <ArrowLeftRight size={18} />
            </span>
            <h2 className="cg-list-title">Transaction Types</h2>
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
                  placeholder="Name, short name or code"
                  aria-label="Search transaction types"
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
              Add Transaction Type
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
                <th>Voucher Type</th>
                <th>Transaction Name</th>
                <th>Short Name</th>
                <th>Series</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={9} className="cg-table-state">
                    <LoadingSpinner label="Loading transaction types…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={9} className="cg-table-state">
                    No transaction types found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.transactionTypeId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${record.transactionTypeName}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.transactionTypeId}/edit`)}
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
                        title={
                          canToggle(record)
                            ? isActive(record)
                              ? 'Deactivate'
                              : 'Activate'
                            : 'System type — cannot deactivate'
                        }
                        disabled={busyId === record.transactionTypeId || !canToggle(record)}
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
                        title={record.isSystemType ? 'System record — cannot delete' : 'Delete'}
                        disabled={busyId === record.transactionTypeId || record.isSystemType}
                        onClick={() => setPendingDelete(record)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <span className="mc-badge">{record.voucherType}</span>
                    </td>
                    <td>
                      <div className="enr-stack">
                        <span className="enr-stack-title">{record.transactionTypeName}</span>
                        <span className="enr-stack-sub">{record.transactionTypeCode}</span>
                      </div>
                    </td>
                    <td>{record.shortName ?? '—'}</td>
                    <td>{record.seriesType ?? '—'}</td>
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
            ? 'Deactivate Transaction Type'
            : 'Activate Transaction Type'
        }
        message={
          pendingToggle
            ? `${isActive(pendingToggle) ? 'Deactivate' : 'Activate'} transaction type "${pendingToggle.transactionTypeName}"?`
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
        title="Delete Transaction Type"
        message={
          pendingDelete
            ? `Delete transaction type "${pendingDelete.transactionTypeName}" (${pendingDelete.transactionTypeCode})? It will no longer be shown.`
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
