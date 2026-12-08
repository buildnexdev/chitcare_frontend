import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { getApiMessage } from '../../services/apiEnvelope';
import { selfChitApi, type SelfChitRecord } from '../../services/selfChitService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/members/self-chit-entry-list';
const ENTRY_PATH = '/masters/members/self-chit-entry';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

export default function SelfChitListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [records, setRecords] = useState<SelfChitRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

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
    setError(null);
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
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load self chits.'));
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
  const selected = records.find((row) => row.selfChitId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      dateRange,
      search: search.trim(),
    });
  };

  const resetFilters = () => {
    setFilterBranchId('');
    setDateRange('current-year');
    setSearch('');
    setPage(1);
    setApplied({
      branchId: '',
      dateRange: 'current-year',
      search: '',
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    resetFilters();
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = (record: SelfChitRecord) => navigate(`${ENTRY_PATH}/${record.selfChitId}/edit`);

  const handleDelete = async () => {
    if (!selected) return;
    if (
      !window.confirm(
        `Delete self chit for ${selected.primaryMemberName ?? 'selected person'}?`
      )
    ) {
      return;
    }
    setDeleteBusy(true);
    try {
      await selfChitApi.remove(selected.selfChitId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete self chit.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Self Chit List"
        description="View self chit persons and their linked subscribers. Select a row to edit or delete."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 d-flex align-items-center gap-2 text-uppercase fw-bold">
            <Users size={16} className="text-primary" />
            Self Chits List
          </h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              Branch <span className="text-danger">*</span>
            </label>
            <select
              className="form-select"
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
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value)}
            >
              <option value="current-year">Current Year</option>
              <option value="last-year">Last Year</option>
              <option value="all">All Years</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">First Name</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Self chit person name"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-1">
            <label className="form-label small mb-1">Page Size</label>
            <select
              className="form-select"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {[15, 25, 50].map((size) => (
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
                <th style={{ width: 56 }}>Edit</th>
                <th style={{ width: 70 }}>Delete</th>
                <th>Name</th>
                <th>S/o D/o</th>
                <th>Mobile</th>
                <th>No.Of.Persons</th>
                <th>Names</th>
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
                    No self chits found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.selfChitId}
                    className={selectedId === row.selfChitId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.selfChitId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-self-chit-edit"
                        checked={selectedId === row.selfChitId}
                        onChange={() => setSelectedId(row.selfChitId)}
                        aria-label={`Select ${row.primaryMemberName} for edit`}
                      />
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-self-chit-delete"
                        checked={selectedId === row.selfChitId}
                        onChange={() => setSelectedId(row.selfChitId)}
                        aria-label={`Select ${row.primaryMemberName} for delete`}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{row.primaryMemberName ?? '—'}</div>
                      <div className="text-muted small">{row.primaryMemberCode}</div>
                    </td>
                    <td>{row.fatherHusbandName ?? '—'}</td>
                    <td>{row.mobileNumber ?? '—'}</td>
                    <td>{row.personCount}</td>
                    <td>
                      {(row.persons ?? []).length ? (
                        <ul className="mb-0 ps-3">
                          {row.persons.map((person) => (
                            <li key={person.memberId}>{person.memberName ?? '—'}</li>
                          ))}
                        </ul>
                      ) : (
                        '—'
                      )}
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
              onClick={() => selected && openEdit(selected)}
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              type="button"
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || deleteBusy}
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
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prev
            </button>
            <span className="small text-muted">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
