/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the footer entry list page for the utilities footers.
 */
import {
  Ban,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  PanelBottom,
  Pencil,
  Plus,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { reportFooterApi, type ReportFooterRecord } from '../../../services/reportFooterService';
import '../../../styles/chit-group-list.css';
import '../../../styles/enrollment-list.css';
import '../../../styles/list-views.css';
import '../../../styles/master-crud.css';
import './footers.css';
import { useListPermissions } from '../../../permissions/useListPermissions';

const ENTRY_PATH = '/utilities/footers/footers-entry';
const PAGE_SIZES = [10, 25, 50, 100];
const COLUMNS = ['column1', 'column2', 'column3', 'column4', 'column5', 'column6'] as const;

/*
 * This function is used to define the footerLabel type.
*/
const footerLabel = (row: ReportFooterRecord) =>
  COLUMNS.map((key) => row[key])
    .filter(Boolean)
    .join(' / ') || `Footer #${row.footerId}`;

/*
 * This function is used to define the FooterEntryListPage type.
*/
export default function FooterEntryListPage() {
  const { canAdd, canEdit, canCancel } = useListPermissions('/utilities/footers/footers-entry-list', ENTRY_PATH);
  const navigate = useNavigate();
  const location = useLocation();

  const [flash, setFlash] = useState<string | null>(
    (location.state as { flash?: string } | null)?.flash ?? null
  );
  const [records, setRecords] = useState<ReportFooterRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<ReportFooterRecord | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!flash) return;
    navigate(location.pathname, { replace: true, state: null });
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await reportFooterApi.list({ page, pageSize });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load footers.'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const runCancel = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await reportFooterApi.remove(pending.footerId);
      notifySuccess('Footer cancelled.');
      setPending(null);
      if (records.length === 1 && page > 1) {
        setPage(page - 1);
        return;
      }
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Mark Cancelled failed', getApiMessage(err, 'Unable to cancel footer.'));
    } finally {
      setBusy(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const fromRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const toRow = Math.min(safePage * pageSize, total);
  const columnCount = 1 + COLUMNS.length + 1 + 2;

  return (
    <div className="cg-list-page">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <PanelBottom size={18} />
            </span>
            <h2 className="cg-list-title">Footers List</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={() => navigate(ENTRY_PATH)}>
              <Plus size={16} />
              New Footer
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
          <table className="cg-table enr-table lv-table ft-list-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                {COLUMNS.map((key, index) => (
                  <th key={key}>Column {index + 1}</th>
                ))}
                <th>Status</th>
                {canEdit ? <th className="is-center">Edit</th> : null}
                {canCancel ? <th className="is-center">Cancel</th> : null}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    <LoadingSpinner label="Loading footers…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="cg-table-state">
                    No footers found.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => (
                  <tr key={row.footerId}>
                    <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {COLUMNS.map((key) => (
                      <td key={key} className={row[key] ? undefined : 'ft-col-empty'}>
                        {row[key] || '—'}
                      </td>
                    ))}
                    <td>
                      <span className={`enr-status ${row.status === 'Cancelled' ? 'is-inactive' : 'is-active'}`}>
                        {row.status || 'Active'}
                      </span>
                    </td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        disabled={busy}
                        onClick={() => navigate(`${ENTRY_PATH}/${row.footerId}/edit`)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canCancel ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-close"
                        title="Cancel"
                        disabled={busy || row.status === 'Cancelled'}
                        onClick={() => setPending(row)}
                      >
                        <Ban size={14} />
                      </button>
                    </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {fromRow}-{toRow} of {total}
          </div>
          <div className="cg-footer-controls">
            <label className="cg-per-page">
              <span>Per page</span>
              <select
                value={pageSize}
                aria-label="Rows per page"
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {PAGE_SIZES.map((size) => (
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
              <button type="button" className="cg-pager-btn" disabled={safePage <= 1 || loading} onClick={() => setPage(safePage - 1)} title="Previous page">
                <ChevronLeft size={15} />
              </button>
              <span className="cg-pager-status">
                Page {safePage} / {totalPages}
              </span>
              <button type="button" className="cg-pager-btn" disabled={safePage >= totalPages || loading} onClick={() => setPage(safePage + 1)} title="Next page">
                <ChevronRight size={15} />
              </button>
              <button type="button" className="cg-pager-btn" disabled={safePage >= totalPages || loading} onClick={() => setPage(totalPages)} title="Last page">
                <ChevronLast size={15} />
              </button>
            </div>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Cancel Footer"
        message={pending ? `Cancel footer "${footerLabel(pending)}"? It will be marked as cancelled.` : ''}
        confirmLabel="Mark Cancelled"
        danger
        busy={busy}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={() => void runCancel()}
      />
    </div>
  );
}
