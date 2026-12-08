import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { reportFooterApi, type ReportFooterRecord } from '../../../services/reportFooterService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const LIST_PATH = '/utilities/footers/footers-entry-list';
const ENTRY_PATH = '/utilities/footers/footers-entry';

export default function FooterEntryListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<ReportFooterRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await reportFooterApi.list({ page, pageSize });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load footers.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, refreshKey]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.footerId === selectedId) ?? null;

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm('Delete the selected footer?')) return;
    try {
      await reportFooterApi.remove(selected.footerId);
      setRefreshKey((value) => value + 1);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete footer.'));
    }
  };

  const columns = ['column1', 'column2', 'column3', 'column4', 'column5', 'column6'] as const;

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Footers List"
        description="Utilities → Footers → Footers Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Footers List</h3>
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
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-auto d-flex gap-2">
            <button
              type="button"
              className="btn btn-success"
              onClick={() => {
                setPage(1);
                setRefreshKey((value) => value + 1);
              }}
            >
              View
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                if (nav?.backTo) navigate(nav.backTo);
              }}
            >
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
                {columns.map((column, index) => (
                  <th key={column}>Column-{index + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    No footers found.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.footerId}
                    className={selectedId === row.footerId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.footerId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-footer"
                        checked={selectedId === row.footerId}
                        onChange={() => setSelectedId(row.footerId)}
                        aria-label="Select footer row"
                      />
                    </td>
                    {columns.map((column) => (
                      <td key={`${row.footerId}-${column}`}>{row[column] || '—'}</td>
                    ))}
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
              onClick={() => navigate(ENTRY_PATH)}
            >
              <Plus size={15} />
              New
            </button>
            <button
              type="button"
              className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() =>
                selected && navigate(`${ENTRY_PATH}/${selected.footerId}/edit`)
              }
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected}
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