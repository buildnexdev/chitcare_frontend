/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the self chit list page.
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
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
import { getApiMessage } from '../../services/apiEnvelope';
import { selfChitApi, type SelfChitRecord } from '../../services/selfChitService';
import '../../styles/chit-group-list.css';
import '../../styles/self-chit-list.css';
import '../../styles/list-views.css';
import { useListPermissions } from '../../permissions/useListPermissions';

const ENTRY_PATH = '/masters/members/self-chit-entry';

/*
 * This function is used to define the personNames type.
*/
const personNames = (record: SelfChitRecord) =>
  (record.persons ?? []).length
    ? (record.persons ?? []).map((person) => person.memberName ?? '—').join(', ')
    : '—';

/*
 * This function is used to define the yearRange type.
*/
const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

/*
 * This function is used to define the SelfChitListPage type.
*/
export default function SelfChitListPage() {
  const { canAdd, canEdit, canDelete } = useListPermissions('/masters/members/self-chit-entry-list', ENTRY_PATH);
  const navigate = useNavigate();

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [records, setRecords] = useState<SelfChitRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SelfChitRecord | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [dateRange, setDateRange] = useState('current-year');
  const [search, setSearch] = useState('');

  const [applied, setApplied] = useState({
    branchId: '',
    dateRange: 'current-year',
    search: '',
  });

  const dateParams = (range: string) => {
    if (range === 'current-year') return yearRange(0);
    if (range === 'last-year') return yearRange(-1);
    return { from: undefined as string | undefined, to: undefined as string | undefined };
  };

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const dates = dateParams(applied.dateRange);
      const result = await selfChitApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        createdFrom: dates.from,
        createdTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      notifyError('Unable to load', getApiMessage(err, 'Unable to load self chits.'));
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

  const totalPages = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(page, 1), totalPages);

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      dateRange,
      search: search.trim(),
    });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: SelfChitRecord) =>
    navigate(`${ENTRY_PATH}/${record.selfChitId}/edit`);

  const requestDelete = (record: SelfChitRecord) => {
    setPendingDelete(record);
  };

  const runDelete = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      await selfChitApi.remove(pendingDelete.selfChitId);
      notifySuccess('Self chit deleted.');
      setPendingDelete(null);
      await loadRecords();
    } catch (err: unknown) {
      notifyError('Delete failed', getApiMessage(err, 'Unable to delete self chit.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="cg-list-page cg-list-page--self-chits">
      <section className="cg-list-panel">
        <header className="cg-list-header">
          <div className="cg-list-header-left">
            <span className="lv-head-icon" aria-hidden="true">
              <UsersRound size={18} />
            </span>
            <h2 className="cg-list-title">Self Chit List</h2>
            <span className="lv-head-sep" aria-hidden="true">|</span>
            <span className="cg-list-total">Total: {total}</span>
          </div>
          <div className="cg-list-filters">
            <label className="cg-filter-field">
              <span>Branch</span>
              <select
                value={filterBranchId}
                onChange={(event) => setFilterBranchId(event.target.value)}
              >
                <option value="">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.branchID} value={branch.branchID}>
                    {branch.branchName}
                  </option>
                ))}
              </select>
            </label>

            <label className="cg-filter-field">
              <span>Date Range</span>
              <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
                <option value="current-year">Current Year</option>
                <option value="last-year">Last Year</option>
                <option value="all">All Years</option>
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
                  placeholder="Self chit person name"
                  aria-label="Search self chits"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters();
                  }}
                  autoFocus
                />
              ) : null}
            </div>
            {canAdd ? (
            <button type="button" className="cg-list-add-btn" onClick={openCreate}>
              <Plus size={16} />
              New Self Chit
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
                {canDelete ? <th className="is-center">Delete</th> : null}
                <th>Name</th>
                <th>S/o D/o</th>
                <th>Mobile</th>
                <th className="is-center">No. Of Persons</th>
                <th>Names</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={8} className="cg-table-state">
                    <LoadingSpinner label="Loading self chits…" size="sm" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={8} className="cg-table-state">
                    No self chits found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row, index) => (
                  <tr key={row.selfChitId} className="cg-table-row">
                      <td className="is-center">{(safePage - 1) * pageSize + index + 1}</td>
                    {canEdit ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-edit"
                        title="Edit"
                        aria-label={`Edit ${row.primaryMemberName ?? 'self chit'}`}
                        onClick={() => openEdit(row)}
                      >
                        <Pencil size={14} />
                      </button>
                    </td>
                    ) : null}
                    {canDelete ? (
                    <td className="is-center">
                      <button
                        type="button"
                        className="cg-action-btn is-delete"
                        title="Delete"
                        aria-label={`Delete ${row.primaryMemberName ?? 'self chit'}`}
                        disabled={deleteBusy}
                        onClick={() => requestDelete(row)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                    ) : null}
                    <td>
                      <span className="cg-group-name">{row.primaryMemberName ?? '—'}</span>
                    </td>
                    <td>{row.fatherHusbandName ?? '—'}</td>
                    <td>{row.mobileNumber ?? '—'}</td>
                    <td className="is-center">{row.personCount}</td>
                    <td className="sch-names" title={personNames(row)}>
                      {personNames(row)}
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
        open={Boolean(pendingDelete)}
        title="Delete self chit"
        message={
          pendingDelete
            ? `Delete self chit for "${pendingDelete.primaryMemberName ?? 'selected person'}"?`
            : ''
        }
        confirmLabel="Delete"
        danger
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setPendingDelete(null);
        }}
        onConfirm={() => {
          void runDelete();
        }}
      />
    </div>
  );
}
