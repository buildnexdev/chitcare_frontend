import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  ATTACH_TYPE_OPTIONS,
  suitFileEpAttachmentApi,
  type SuitFileEpAttachmentRecord,
} from '../../services/suitFileEpAttachmentService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/transactions/suite-file/ep-attachments-entry-list';
const ENTRY_PATH = '/transactions/suite-file/ep-attachments-entry';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export default function SuitFileEpAttachmentListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [records, setRecords] = useState<SuitFileEpAttachmentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [attachType, setAttachType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [epNoFrom, setEpNoFrom] = useState('');
  const [epNoTo, setEpNoTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    attachType: '',
    dateFrom: '',
    dateTo: '',
    epNoFrom: '',
    epNoTo: '',
  });

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
      setRecords([]);
      setTotal(0);
      setSelectedId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await suitFileEpAttachmentApi.list({
        page,
        pageSize,
        branchId: Number(applied.branchId),
        attachType: applied.attachType || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
        epNoFrom: applied.epNoFrom || undefined,
        epNoTo: applied.epNoTo || undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load EP attachments.'));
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.attachmentId === selectedId) ?? null;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list EP attachments.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      attachType,
      dateFrom,
      dateTo,
      epNoFrom,
      epNoTo,
    });
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="EP Attachments Entry List"
        description="Transactions → Suite File → EP Attachments Entry List"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Attach Type</label>
            <select
              className="form-select"
              value={attachType}
              onChange={(event) => setAttachType(event.target.value)}
            >
              <option value="">All</option>
              {ATTACH_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Date From</label>
            <input
              type="date"
              className="form-control"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-1">Date To</label>
            <input
              type="date"
              className="form-control"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </div>
          <div className="col-6 col-md-1">
            <label className="form-label small mb-1">From</label>
            <input
              className="form-control"
              value={epNoFrom}
              onChange={(event) => setEpNoFrom(event.target.value)}
            />
          </div>
          <div className="col-6 col-md-1">
            <label className="form-label small mb-1">To</label>
            <input
              className="form-control"
              value={epNoTo}
              onChange={(event) => setEpNoTo(event.target.value)}
            />
          </div>
          <div className="col-6 col-md-1">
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
          <div className="col-md-auto">
            <button type="button" className="btn btn-success" onClick={applyFilters}>
              View
            </button>
          </div>
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 44 }} />
                <th>EP No</th>
                <th>Attach Date</th>
                <th>Type</th>
                <th>SF No</th>
                <th>Name</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    Select a branch and click View.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    Sorry there are no Results
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.attachmentId}
                    className={selectedId === row.attachmentId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.attachmentId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-ep-attachment"
                        checked={selectedId === row.attachmentId}
                        onChange={() => setSelectedId(row.attachmentId)}
                      />
                    </td>
                    <td>{row.epNo || '—'}</td>
                    <td>{formatDate(row.epAttachDate)}</td>
                    <td>{row.attachType || '—'}</td>
                    <td>{row.suitFileNo || '—'}</td>
                    <td>{row.subscriberName || '—'}</td>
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
                selected && navigate(`${ENTRY_PATH}/${selected.attachmentId}/edit`)
              }
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy}
              onClick={() => {
                if (!selected) return;
                if (!window.confirm(`Delete EP attachment ${selected.epNo}?`)) return;
                setBusy(true);
                void suitFileEpAttachmentApi
                  .remove(selected.attachmentId)
                  .then(() => loadRecords())
                  .catch((err: unknown) =>
                    setError(getApiMessage(err, 'Unable to delete EP attachment.'))
                  )
                  .finally(() => setBusy(false));
              }}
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