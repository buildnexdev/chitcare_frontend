import {
  CheckCircle2,
  Download,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  buildFdrRenewFormData,
  FDR_STATUSES,
  fdrApi,
  resolveUploadUrl,
  type FdrRecord,
} from '../../services/fdrService';
import '../../styles/employee-list.css';

const LIST_PATH = '/chit-group/fdr-information';

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      });

const statusBadgeClass = (status: string) => {
  switch (status) {
    case 'Active':
      return 'text-bg-success';
    case 'Matured':
      return 'text-bg-info';
    case 'Closed':
      return 'text-bg-secondary';
    case 'Renewed':
      return 'text-bg-primary';
    default:
      return 'text-bg-warning';
  }
};

const canRenewOrClose = (status: string) => status === 'Active' || status === 'Matured';
const canMarkMatured = (status: string) => status === 'Active';

type RenewModalState = {
  record: FdrRecord;
  fdrNumber: string;
  maturityDate: string;
  submitting: boolean;
  error: string | null;
};

export default function FdrPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<FdrRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    groupId: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [renewModal, setRenewModal] = useState<RenewModalState | null>(null);
  const pageSize = 20;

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
    setError(null);
    try {
      const result = await fdrApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        fdrStatus: applied.status || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load FDR records.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, applied]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const applyFilters = () => {
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      groupId: filterGroupId,
      status: filterStatus,
    });
  };

  const apiErrorMessage = (err: unknown, fallback: string) =>
    ((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data
      ?.message ??
      (err as { response?: { data?: { error?: string } } })?.response?.data?.error) ??
    fallback;

  const handleDownload = (record: FdrRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleMarkMatured = async (record: FdrRecord) => {
    if (!canMarkMatured(record.fdrStatus)) return;
    if (!window.confirm(`Mark FDR "${record.fdrNumber}" as Matured?`)) return;
    try {
      await fdrApi.mature(record.fdrId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to mark FDR as matured.'));
    }
  };

  const handleClose = async (record: FdrRecord) => {
    if (!canRenewOrClose(record.fdrStatus)) return;
    if (!window.confirm(`Close FDR "${record.fdrNumber}"? This cannot be undone.`)) return;
    try {
      await fdrApi.close(record.fdrId);
      await loadRecords();
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Unable to close FDR.'));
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
      await loadRecords();
    } catch (err: unknown) {
      setRenewModal((current) =>
        current
          ? {
              ...current,
              submitting: false,
              error: apiErrorMessage(err, 'Unable to renew FDR.'),
            }
          : null
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">FDR Information</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">
            Fixed deposit receipt records for chit groups
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="Add FDR"
            aria-label="Add FDR"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="FDR number, group, bank..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">All</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Chit Group</label>
            <select
              className="form-select"
              value={filterGroupId}
              onChange={(event) => setFilterGroupId(event.target.value)}
            >
              <option value="">All</option>
              {groups.map((group) => (
                <option key={group.groupId} value={String(group.groupId)}>
                  {group.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">FDR Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              {FDR_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <button type="button" className="btn btn-primary w-100" onClick={applyFilters}>
              Apply
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>FDR Number</th>
                <th>FDR Date</th>
                <th>Chit Group</th>
                <th>PSO Number</th>
                <th>Bank Name</th>
                <th>Deposit Amount</th>
                <th>Interest Rate</th>
                <th>Maturity Date</th>
                <th>Maturity Amount</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center text-muted py-4">
                    No FDR records found. Click + to create one.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.fdrId}>
                    <td className="fw-semibold">{record.fdrNumber}</td>
                    <td>{formatDate(record.fdrDate)}</td>
                    <td>{record.groupName || '-'}</td>
                    <td>{record.psoNumber || '-'}</td>
                    <td>{record.bankName || '-'}</td>
                    <td>{money(record.depositAmount)}</td>
                    <td>
                      {record.interestRate != null ? `${record.interestRate}%` : '-'}
                    </td>
                    <td>{formatDate(record.maturityDate)}</td>
                    <td>{money(record.maturityAmount)}</td>
                    <td>
                      <span className={`badge ${statusBadgeClass(record.fdrStatus)}`}>
                        {record.fdrStatus}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2 flex-wrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/view`)}
                        >
                          <Eye size={14} />
                        </button>
                        {record.fdrStatus !== 'Closed' &&
                          record.fdrStatus !== 'Renewed' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              title="Edit"
                              onClick={() => navigate(`${LIST_PATH}/${record.fdrId}/edit`)}
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                        {record.documentFilePath ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Download Document"
                            onClick={() => handleDownload(record)}
                          >
                            <Download size={14} />
                          </button>
                        ) : null}
                        {canRenewOrClose(record.fdrStatus) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-info"
                            title="Renew FDR"
                            onClick={() => openRenewModal(record)}
                          >
                            <RefreshCw size={14} />
                          </button>
                        )}
                        {canMarkMatured(record.fdrStatus) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success"
                            title="Mark Matured"
                            onClick={() => void handleMarkMatured(record)}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}
                        {canRenewOrClose(record.fdrStatus) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Close FDR"
                            onClick={() => void handleClose(record)}
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total} FDR records
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Prev
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled>
            {page} / {totalPages}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          >
            Next
          </button>
        </div>
      </div>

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
