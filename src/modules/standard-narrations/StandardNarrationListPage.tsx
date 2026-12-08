import { Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  standardNarrationApi,
  type StandardNarrationRecord,
} from '../../services/standardNarrationService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/standard-narrations';
const ENTRY_PATH = '/masters/standard-narrations/add';

export default function StandardNarrationListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<StandardNarrationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await standardNarrationApi.list({ page, pageSize });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load standard narrations.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.narrationId === selectedId) ?? null;

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
    }
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`/masters/standard-narrations/${selected.narrationId}/edit`);
  };

  const handleActivate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await standardNarrationApi.activate(selected.narrationId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to activate standard narration.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    if (!selected) return;
    if (
      !window.confirm(
        `Deactivate standard narration "${selected.narrationTemplate.slice(0, 60)}"?`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await standardNarrationApi.deactivate(selected.narrationId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to deactivate standard narration.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (
      !window.confirm(
        `Delete this standard narration? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await standardNarrationApi.remove(selected.narrationId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete standard narration.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Standard Narration List"
        description="View and manage standard narrations under Masters."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Standard Narration List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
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
            <button type="button" className="btn btn-success" onClick={() => void loadRecords()}>
              View
            </button>
            {nav?.backTo ? (
              <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
                Back
              </button>
            ) : null}
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>Narration</th>
                <th>Account Name</th>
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
                    No standard narrations found.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.narrationId}
                    className={selectedId === row.narrationId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.narrationId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-standard-narration"
                        checked={selectedId === row.narrationId}
                        onChange={() => setSelectedId(row.narrationId)}
                        aria-label="Select standard narration"
                      />
                    </td>
                    <td>
                      <div className="text-break">{row.narrationTemplate}</div>
                    </td>
                    <td>{row.accountName ?? '—'}</td>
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
              disabled={!selected || busy}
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