import { Pencil, Plus, Power, PowerOff, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  costCategoryApi,
  type CostCategoryRecord,
} from '../../services/costCategoryService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/cost-categories';
const ENTRY_PATH = '/masters/cost-categories/add';

export default function CostCategoryListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<CostCategoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [accountName, setAccountName] = useState('');
  const [appliedAccountName, setAppliedAccountName] = useState('');

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await costCategoryApi.list({
        page,
        pageSize,
        accountName: appliedAccountName || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load cost categories.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedAccountName]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.categoryId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setAppliedAccountName(accountName.trim());
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setAccountName('');
    setAppliedAccountName('');
    setPage(1);
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`/masters/cost-categories/${selected.categoryId}/edit`);
  };

  const handleActivate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await costCategoryApi.activate(selected.categoryId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to activate cost category.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    if (!selected) return;
    if (!window.confirm(`Deactivate cost category "${selected.categoryName}"?`)) return;
    setBusy(true);
    try {
      await costCategoryApi.deactivate(selected.categoryId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to deactivate cost category.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (
      !window.confirm(`Delete cost category "${selected.categoryName}"? This cannot be undone.`)
    ) {
      return;
    }
    setBusy(true);
    try {
      await costCategoryApi.remove(selected.categoryId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete cost category.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Cost Category Entry List"
        description="View and manage cost categories under Masters → Accounts."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Cost Category List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">Account</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                placeholder="Account name"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Page Size</label>
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button type="button" className="btn btn-success" onClick={applyFilters}>
              View
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>CCName</th>
                <th>Account</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-muted py-4">
                    No cost categories found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.categoryId}
                    className={selectedId === row.categoryId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.categoryId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-cost-category"
                        checked={selectedId === row.categoryId}
                        onChange={() => setSelectedId(row.categoryId)}
                        aria-label={`Select ${row.categoryName}`}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{row.categoryName}</div>
                      <div className="text-muted small">{row.categoryCode}</div>
                    </td>
                    <td>{row.expenseLedgerAccountName ?? '—'}</td>
                    <td>
                      <StatusBadge>{row.status}</StatusBadge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary d-inline-flex align-items-center gap-2"
              onClick={openCreate}
            >
              <Plus size={15} />
              New
            </button>
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={openEdit}
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-success d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected?.status === 'Active'}
              onClick={() => void handleActivate()}
            >
              <Power size={15} />
              Activate
            </button>
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected?.status === 'Inactive'}
              onClick={() => void handleDeactivate()}
            >
              <PowerOff size={15} />
              Deactivate
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected?.isSystemCategory}
              onClick={() => void handleDelete()}
            >
              <Trash2 size={15} />
              Delete
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              Prev
            </button>
            <span className="small text-muted">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}