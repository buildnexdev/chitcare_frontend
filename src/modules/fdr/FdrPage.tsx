/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the fdr page.
 */
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Landmark,
  LayoutGrid,
  Layers3,
  List,
  Pencil,
  Percent,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
} from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  buildFdrRenewFormData,
  FDR_STATUSES,
  fdrApi,
  resolveUploadUrl,
  type FdrRecord,
} from '../../services/fdrService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/list-views.css';

const LIST_PATH = '/chit-group/fdr-information';
const VIEW_MODE_KEY = 'fdr-list-view';

/*
 * This function is used to define the ViewMode type.
*/
type ViewMode = 'table' | 'grid';

/*
 * This function is used to define the readViewMode type.
*/
const readViewMode = (): ViewMode =>
  localStorage.getItem(VIEW_MODE_KEY) === 'grid' ? 'grid' : 'table';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '—';

/*
 * This function is used to define the money type.
*/
const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

/*
 * This function is used to define the statusClass type.
*/
const statusClass = (status: string) => {
  const key = status.trim().toLowerCase();
  if (key === 'active') return 'is-active';
  if (key === 'matured') return 'is-pending';
  if (key === 'closed') return 'is-inactive';
  if (key === 'renewed') return 'is-default';
  return 'is-default';
};

/*
 * This function is used to define the canRenewOrClose type.
*/
const canRenewOrClose = (status: string) => status === 'Active' || status === 'Matured';

/*
 * This function is used to define the canMarkMatured type.
*/
const canMarkMatured = (status: string) => status === 'Active';

/*
 * This function is used to define the canEdit type.
*/
const canEdit = (status: string) => status !== 'Closed' && status !== 'Renewed';

/*
 * This function is used to define the RenewModalState type.
*/
type RenewModalState = {
  record: FdrRecord;
  fdrNumber: string;
  maturityDate: string;
  submitting: boolean;
  error: string | null;
};

/*
 * This function is used to define the PendingAction type.
*/
type PendingAction =
  | { type: 'mature'; record: FdrRecord }
  | { type: 'close'; record: FdrRecord };

/*
 * This function is used to define the FdrPage type.
*/
export default function FdrPage() {
  const navigate = useNavigate();

  const [records, setRecords] = useState<FdrRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(readViewMode);

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem(VIEW_MODE_KEY, mode);
  };
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [applied, setApplied] = useState({
    search: '',
    branchId: '',
    groupId: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [renewModal, setRenewModal] = useState<RenewModalState | null>(null);

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setGroups(groupResult.data);
    } catch {
      setBranches([]);
      setGroups([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fdrApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        fdrStatus: applied.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load FDR records.'));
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

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  const applyFilters = () => {
    setPage(1);
    setApplied({
      search: search.trim(),
      branchId: filterBranchId,
      groupId: filterGroupId,
      status: filterStatus,
    });
  };

  const handlePreviewDocument = (record: FdrRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) {
      notifyError('No document', 'No FDR document is attached to this record.');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const runPendingAction = async () => {
    if (!pendingAction) return;
    setBusyId(pendingAction.record.fdrId);
    try {
      if (pendingAction.type === 'mature') {
        await fdrApi.mature(pendingAction.record.fdrId);
        notifySuccess('FDR marked as matured.');
      } else {
        await fdrApi.close(pendingAction.record.fdrId);
        notifySuccess('FDR closed.');
      }
      setPendingAction(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError(
        'Action failed',
        getApiMessage(
          err,
          pendingAction.type === 'mature'
            ? 'Unable to mark FDR as matured.'
            : 'Unable to close FDR.'
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const openRenewModal = (record: FdrRecord) => {
    if (!canRenewOrClose(record.fdrStatus)) return;
    setRenewModal({
      record,
      fdrNumber: '',
      maturityDate: '',
      submitting: false,
      error: null,
    });
  };

  const submitRenew = async () => {
    if (!renewModal) return;
    const { record, fdrNumber, maturityDate } = renewModal;
    if (!fdrNumber.trim() || !maturityDate) {
      setRenewModal({
        ...renewModal,
        error: 'New FDR number and maturity date are required.',
      });
      return;
    }
    setRenewModal({ ...renewModal, submitting: true, error: null });
    try {
      const formData = buildFdrRenewFormData({
        fdrNumber: fdrNumber.trim(),
        maturityDate,
      });
      await fdrApi.renew(record.fdrId, formData);
      setRenewModal(null);
      notifySuccess('FDR renewed.');
      await loadRecords();
    } catch (err: unknown) {
      setRenewModal((current) =>
        current
          ? {
              ...current,
              submitting: false,
              error: getApiMessage(err, 'Unable to renew FDR.'),
            }
          : null
      );
    }
  };

  const filteredGroups = filterBranchId
    ? groups.filter((group) => String(group.branchId) === filterBranchId)
    : groups;

  return (
    <div className="cg-list-page">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <PiggyBank size={18} />
            </span>
            <h2 className="cg-list-title">FDR Information</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-header-right">
            <div className="lv-toggle" role="group" aria-label="Change view">
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'table' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'table'}
                title="Table view"
                onClick={() => changeViewMode('table')}
              >
                <List size={15} />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`lv-toggle-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                onClick={() => changeViewMode('grid')}
              >
                <LayoutGrid size={15} />
                <span>Grid</span>
              </button>
            </div>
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
                  placeholder="FDR number / group / bank"
                  aria-label="Search FDR records"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            <button
              type="button"
              className="cg-list-add-btn"
              onClick={() => navigate(`${LIST_PATH}/add`)}
            >
              <Plus size={16} />
              Add FDR
            </button>
          </div>
        </header>

        <div className="cg-list-filters">
          <label className="cg-filter-field">
            <span>Branch</span>
            <select
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterGroupId('');
              }}
            >
              <option value="">All Branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>Chit Group</span>
            <select
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All Groups</option>
              {filteredGroups.map((group) => (
                <option key={group.groupId} value={String(group.groupId)}>
                  {group.groupCode ? `${group.groupCode} — ` : ''}
                  {group.groupName}
                </option>
              ))}
            </select>
          </label>

          <label className="cg-filter-field">
            <span>FDR Status</span>
            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All Status</option>
              {FDR_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <div className="cg-filter-actions">
            <button type="button" className="cg-view-btn" onClick={applyFilters}>
              View
            </button>
          </div>
        </div>

        {viewMode === 'grid' ? (
          <div className="lv-grid-wrap">
            {loading ? (
              <div className="lv-grid-state">
                <LoadingSpinner label="Loading FDR records…" size="sm" />
              </div>
            ) : records.length === 0 ? (
              <div className="lv-grid-state">No FDR records found for the selected filters.</div>
            ) : (
              <div className="lv-grid">
                {records.map((record) => (
                  <article key={record.fdrId} className="lv-card">
                    <header className="lv-card-head">
                      <div className="lv-card-avatar" aria-hidden="true">
                        <PiggyBank size={18} />
                      </div>
                      <div className="lv-card-title-wrap">
                        <h3 className="lv-card-title">{record.fdrNumber}</h3>
                        <span className="lv-card-sub">
                          {record.psoNumber || record.fdrCode || '—'}
                        </span>
                      </div>
                      <span className={`enr-status ${statusClass(record.fdrStatus)}`}>
                        {record.fdrStatus}
                      </span>
                    </header>

                    <div className="lv-card-amount">
                      <span>Deposit</span>
                      <strong>{money(record.depositAmount)}</strong>
                    </div>

                    <dl className="lv-card-meta">
                      <div>
                        <dt>
                          <Calendar size={13} /> FDR Date
                        </dt>
                        <dd>{formatDate(record.fdrDate)}</dd>
                      </div>
                      <div>
                        <dt>
                          <Percent size={13} /> Interest
                        </dt>
                        <dd>{record.interestRate != null ? `${record.interestRate}%` : '—'}</dd>
                      </div>
                      <div>
                        <dt>
                          <CalendarCheck size={13} /> Maturity
                        </dt>
                        <dd>{formatDate(record.maturityDate)}</dd>
                      </div>
                      <div>
                        <dt>
                          <PiggyBank size={13} /> Maturity Amt
                        </dt>
                        <dd>{money(record.maturityAmount)}</dd>
                      </div>
                      <div>
                        <dt>
                          <Layers3 size={13} /> Group
                        </dt>
                        <dd>{record.groupName || record.groupCode || '—'}</dd>
                      </div>
                      <div className="lv-card-meta-wide">
                        <dt>
                          <Landmark size={13} /> Bank
                        </dt>
                        <dd>
                          {record.bankName || '—'}
                          {record.bankBranch ? ` · ${record.bankBranch}` : ''}
                        </dd>
                      </div>
                    </dl>

                    <footer className="lv-card-actions">
                      <button
                        type="button"
                        className="lv-card-btn is-edit"
                        disabled={!canEdit(record.fdrStatus)}
                        onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/edit`)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="View"
                        onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/view`)}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title={record.documentFilePath ? 'Preview document' : 'No document'}
                        disabled={!record.documentFilePath}
                        onClick={() => handlePreviewDocument(record)}
                      >
                        <FileText size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="Renew FDR"
                        disabled={!canRenewOrClose(record.fdrStatus)}
                        onClick={() => openRenewModal(record)}
                      >
                        <RefreshCw size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn"
                        title="Mark Matured"
                        disabled={!canMarkMatured(record.fdrStatus) || busyId === record.fdrId}
                        onClick={() => setPendingAction({ type: 'mature', record })}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="lv-card-btn is-delete"
                        title="Close FDR"
                        disabled={!canRenewOrClose(record.fdrStatus) || busyId === record.fdrId}
                        onClick={() => setPendingAction({ type: 'close', record })}
                      >
                        <XCircle size={14} />
                      </button>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table enr-table lv-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                <th>FDR Number</th>
                <th>FDR Date</th>
                <th>Chit Group</th>
                <th>Bank</th>
                <th className="is-end">Deposit</th>
                <th className="is-center">Interest</th>
                <th>Maturity</th>
                <th>Status</th>
                <th className="is-center">View</th>
                <th className="is-center">Edit</th>
                <th className="is-center">Doc</th>
                <th className="is-center">Renew</th>
                <th className="is-center">Mature</th>
                <th className="is-center">Close</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={15} className="cg-table-state">
                    <LoadingSpinner label="Loading FDR records…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={15} className="cg-table-state">
                    No FDR records found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const serial = (safePage - 1) * pageSize + index + 1;
                  return (
                    <tr key={record.fdrId}>
                      <td className="is-center">{serial}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">{record.fdrNumber}</span>
                          <span className="enr-stack-sub">
                            {record.psoNumber || record.fdrCode || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="is-nowrap">{formatDate(record.fdrDate)}</td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.groupName || '—'}
                          </span>
                          <span className="enr-stack-sub">{record.groupCode || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {record.bankName || '—'}
                          </span>
                          <span className="enr-stack-sub">
                            {record.bankBranch || record.ifscCode || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="is-end cg-amount">{money(record.depositAmount)}</td>
                      <td className="is-center">
                        {record.interestRate != null ? `${record.interestRate}%` : '—'}
                      </td>
                      <td>
                        <div className="enr-stack">
                          <span className="enr-stack-title">
                            {formatDate(record.maturityDate)}
                          </span>
                          <span className="enr-stack-sub">
                            {money(record.maturityAmount)}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`enr-status ${statusClass(record.fdrStatus)}`}>
                          {record.fdrStatus}
                        </span>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-view"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Edit"
                          disabled={!canEdit(record.fdrStatus)}
                          onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/edit`)}
                        >
                          <Pencil size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-doc"
                          title={
                            record.documentFilePath
                              ? 'Preview document'
                              : 'No document'
                          }
                          disabled={!record.documentFilePath}
                          onClick={() => handlePreviewDocument(record)}
                        >
                          <FileText size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Renew FDR"
                          disabled={!canRenewOrClose(record.fdrStatus)}
                          onClick={() => openRenewModal(record)}
                        >
                          <RefreshCw size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-edit"
                          title="Mark Matured"
                          disabled={
                            !canMarkMatured(record.fdrStatus) || busyId === record.fdrId
                          }
                          onClick={() =>
                            setPendingAction({ type: 'mature', record })
                          }
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      </td>
                      <td className="is-center">
                        <button
                          type="button"
                          className="cg-action-btn is-close"
                          title="Close FDR"
                          disabled={
                            !canRenewOrClose(record.fdrStatus) || busyId === record.fdrId
                          }
                          onClick={() =>
                            setPendingAction({ type: 'close', record })
                          }
                        >
                          <XCircle size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        )}

        <footer className="cg-list-footer">
          <div className="cg-footer-meta">
            Showing {from}-{to} of {total}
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
                {[15, 25, 50, 100].map((size) => (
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
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'mature'
            ? 'Mark FDR Matured'
            : pendingAction?.type === 'close'
              ? 'Close FDR'
              : 'Confirm'
        }
        message={
          pendingAction
            ? pendingAction.type === 'mature'
              ? `Mark FDR "${pendingAction.record.fdrNumber}" as Matured?`
              : `Close FDR "${pendingAction.record.fdrNumber}"? This cannot be undone.`
            : ''
        }
        confirmLabel={pendingAction?.type === 'mature' ? 'Mark Matured' : 'Close'}
        danger={pendingAction?.type === 'close'}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingAction(null);
        }}
        onConfirm={() => {
          void runPendingAction();
        }}
      />

      {renewModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ background: 'rgba(0,0,0,0.45)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Renew FDR — {renewModal.record.fdrNumber}</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  disabled={renewModal.submitting}
                  onClick={() => setRenewModal(null)}
                />
              </div>
              <div className="modal-body">
                {renewModal.error && (
                  <div className="alert alert-danger py-2">{renewModal.error}</div>
                )}
                <p className="text-muted small">
                  Enter the new FDR number and maturity date. Other deposit details are
                  carried forward from the current record.
                </p>
                <div className="mb-3">
                  <label className="form-label">
                    New FDR Number <span className="text-danger">*</span>
                  </label>
                  <input
                    className="form-control"
                    value={renewModal.fdrNumber}
                    disabled={renewModal.submitting}
                    onChange={(event) =>
                      setRenewModal({
                        ...renewModal,
                        fdrNumber: event.target.value,
                        error: null,
                      })
                    }
                  />
                </div>
                <div className="mb-0">
                  <label className="form-label">
                    New Maturity Date <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={renewModal.maturityDate}
                    disabled={renewModal.submitting}
                    onChange={(event) =>
                      setRenewModal({
                        ...renewModal,
                        maturityDate: event.target.value,
                        error: null,
                      })
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={renewModal.submitting}
                  onClick={() => setRenewModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={renewModal.submitting}
                  onClick={() => void submitRenew()}
                >
                  {renewModal.submitting ? 'Renewing...' : 'Renew FDR'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
