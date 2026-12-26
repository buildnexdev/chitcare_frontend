/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pso page.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileBadge,
  FileText,
  Pencil,
  Plus,
  Power,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ConfirmDialog,
  LoadingSpinner,
  notifyError,
  notifySuccess,
  StatusBadge,
} from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  PSO_STATUSES,
  psoApi,
  resolveUploadUrl,
  type PsoRecord,
} from '../../services/psoService';
import '../../styles/chit-group-list.css';
import '../../styles/pso-list.css';
import '../../styles/list-views.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const LIST_PATH = '/chit-group/pso-information';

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
    : value.toLocaleString('en-IN', { maximumFractionDigits: 0 });

/*
 * This function is used to define the PsoPage type.
*/
export default function PsoPage() {
  const { canAdd, canEdit, canCancel } = useListPermissions('/chit-group/pso-information');
  const navigate = useNavigate();

  const [records, setRecords] = useState<PsoRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterGroupId, setFilterGroupId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const [applied, setApplied] = useState({
    search: '',
    branchId: '',
    groupId: '',
    status: '',
    isActive: '',
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pendingToggle, setPendingToggle] = useState<PsoRecord | null>(null);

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
      const result = await psoApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        groupId: applied.groupId ? Number(applied.groupId) : undefined,
        psoStatus: applied.status || undefined,
        isActive: applied.isActive === '' ? undefined : applied.isActive,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setRecords([]);
      setTotal(0);
      notifyError('Unable to load', getApiMessage(err, 'Unable to load PSO records.'));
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

  const applyFilters = () => {
    setPage(1);
    setApplied({
      search: search.trim(),
      branchId: filterBranchId,
      groupId: filterGroupId,
      status: filterStatus,
      isActive: filterActive,
    });
  };

  const requestToggle = (record: PsoRecord) => {
    setPendingToggle(record);
  };

  const runToggle = async () => {
    if (!pendingToggle) return;
    setBusyId(pendingToggle.psoId);
    try {
      await psoApi.toggleStatus(pendingToggle.psoId);
      notifySuccess(
        pendingToggle.isActive ? 'PSO deactivated.' : 'PSO activated.'
      );
      setPendingToggle(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Status update failed', getApiMessage(err, 'Unable to update PSO status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handlePreviewDocument = (record: PsoRecord) => {
    const url = resolveUploadUrl(record.documentFilePath);
    if (!url) {
      notifyError('No document', 'No PSO document is attached to this record.');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredGroups = filterBranchId
    ? groups.filter((group) => String(group.branchId) === filterBranchId)
    : groups;

  return (
    <div className="cg-list-page cg-list-page--pso">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <FileBadge size={18} />
            </span>
            <h2 className="cg-list-title">PSO Information</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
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
              <span>PSO Status</span>
              <select
                value={filterStatus}
                onChange={(event) => setFilterStatus(event.target.value)}
              >
                <option value="">All Status</option>
                {PSO_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="cg-filter-field">
              <span>Active</span>
              <select
                value={filterActive}
                onChange={(event) => setFilterActive(event.target.value)}
              >
                <option value="">All</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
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
                  placeholder="PSO number / group / registrar"
                  aria-label="Search PSO records"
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
              Add PSO
            </button>
            ) : null}
          </div>
        </header>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table cg-table--legacy lv-table">
            <thead>
              <tr>
                <th className="is-center">S.No</th>
                  {canEdit ? <th className="is-center">Edit</th> : null}
                <th className="is-center">View</th>
                <th className="is-center">Doc</th>
                {canCancel ? <th className="is-center">Active</th> : null}
                <th>PSO Number</th>
                <th>PSO Date</th>
                <th>Group</th>
                <th>Branch</th>
                <th className="is-end">Chit Value</th>
                <th className="is-center">Tickets</th>
                <th>Registrar</th>
                <th>Validity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={14} className="cg-table-state">
                    <LoadingSpinner label="Loading PSO records…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={14} className="cg-table-state">
                    No PSO records found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.psoId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${record.psoNumber}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.psoId}/edit`)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-view"
                        title="View"
                        aria-label={`View ${record.psoNumber}`}
                        onClick={() => navigate(`${LIST_PATH}/${record.psoId}/view`)}
                      >
                        <Eye size={14} />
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
                        {record.documentFilePath ? (
                          <FileText size={14} />
                        ) : (
                          <Download size={14} />
                        )}
                      </button>
                    </td>
                    {canCancel ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className={`cg-action-btn ${
                          record.isActive ? 'is-close' : 'is-edit'
                        }`}
                        title={record.isActive ? 'Deactivate' : 'Activate'}
                        disabled={busyId === record.psoId}
                        onClick={() => requestToggle(record)}
                      >
                        <Power size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <div className="pso-stack">
                        <span className="pso-stack-title">{record.psoNumber}</span>
                        {!record.isActive ? (
                          <span className="pso-stack-sub">Inactive</span>
                        ) : null}
                      </div>
                    </td>
                    <td>{formatDate(record.psoDate)}</td>
                    <td>
                      <div className="pso-stack">
                        <span className="pso-stack-title">
                          {record.groupName || '—'}
                        </span>
                        <span className="pso-stack-sub">{record.groupCode || '—'}</span>
                      </div>
                    </td>
                    <td>{record.branchName || '—'}</td>
                    <td className="is-end cg-amount">{money(record.chitValue)}</td>
                    <td className="is-center">{record.numberOfTickets}</td>
                    <td>{record.registrarOffice || '—'}</td>
                    <td>{formatDate(record.psoValidityDate)}</td>
                    <td>
                      <StatusBadge>{record.psoStatus}</StatusBadge>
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
        open={Boolean(pendingToggle)}
        title={pendingToggle?.isActive ? 'Deactivate PSO' : 'Activate PSO'}
        message={
          pendingToggle
            ? `${pendingToggle.isActive ? 'Deactivate' : 'Activate'} PSO "${pendingToggle.psoNumber}"?`
            : ''
        }
        confirmLabel={pendingToggle?.isActive ? 'Deactivate' : 'Activate'}
        danger={Boolean(pendingToggle?.isActive)}
        busy={busyId !== null}
        onCancel={() => {
          if (busyId === null) setPendingToggle(null);
        }}
        onConfirm={() => {
          void runToggle();
        }}
      />
    </div>
  );
}
