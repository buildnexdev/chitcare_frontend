import { Eye, Link2, Pencil, Plus, Power, PowerOff, Search, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge } from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { getApiMessage } from '../../services/apiEnvelope';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-list.css';

const LIST_PATH = '/masters/staff-management';
const ENTRY_PATH = '/masters/staff-management/new';

const yearRange = (offset = 0) => {
  const year = new Date().getFullYear() + offset;
  return { from: `${year}-01-01`, to: `${year}-12-31` };
};

export default function StaffListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [records, setRecords] = useState<EmployeeListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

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
      const result = await employeeApi.list({
        page,
        pageSize,
        search: applied.search || undefined,
        branchId: applied.branchId ? Number(applied.branchId) : undefined,
        joiningDateFrom: dates.from,
        joiningDateTo: dates.to,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load Staffs.'));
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
  const selected = records.find((row) => row.userID === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      branchId: filterBranchId,
      dateRange,
      search: search.trim(),
    });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterBranchId('');
    setDateRange('current-year');
    setSearch('');
    setPage(1);
    setApplied({ branchId: '', dateRange: 'current-year', search: '' });
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`/masters/staff-management/${selected.userID}/edit`);
  };
  const openView = () => {
    if (!selected) return;
    navigate(`/masters/staff-management/${selected.userID}/view`);
  };

  const handleActivate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await employeeApi.activate(selected.userID);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to activate Staff.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    if (!selected) return;
    if (!window.confirm(`Deactivate staff ${selected.fullName ?? ''}?`)) return;
    setBusy(true);
    try {
      await employeeApi.deactivate(selected.userID);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to deactivate Staff.'));
    } finally {
      setBusy(false);
    }
  };

  const handleGroups = () => {
    if (!selected) return;
    window.alert(
      `${selected.fullName ?? 'Staff'} has no linked chit groups in this view yet. Use chit group masters to assign staff where supported.`
    );
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Staff Creation Entry List"
        description="View staff registrations and activate, deactivate, edit, or inspect linked groups."
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 d-flex align-items-center gap-2 text-uppercase fw-bold">
            <UserRound size={16} className="text-primary" />
            Staff Creation Entry List
          </h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">Branch</label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => setFilterBranchId(event.target.value)}
            >
              <option value="">--All--</option>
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
          <div className="col-md-3">
            <label className="form-label small mb-1">Name</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="First / last name"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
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
                <th>Name</th>
                <th>S/O / D/O</th>
                <th>Place</th>
                <th>Phone</th>
                <th>Activity</th>
                <th>Status</th>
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
                    No Staffs found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.userID}
                    className={selectedId === row.userID ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.userID)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-staff"
                        checked={selectedId === row.userID}
                        onChange={() => setSelectedId(row.userID)}
                        aria-label={`Select ${row.fullName ?? ''}`}
                      />
                    </td>
                    <td>
                      <div className="fw-semibold">{row.fullName}</div>
                      <div className="text-muted small">{row.employeeCode}</div>
                    </td>
                    <td>{row.fatherName ?? '—'}</td>
                    <td>{row.place ?? row.branchName ?? '—'}</td>
                    <td>{row.phoneNumber ?? '—'}</td>
                    <td>{row.activity ?? 'S'}</td>
                    <td>
                      <StatusBadge>{row.employeeStatus ?? 'Active'}</StatusBadge>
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
              disabled={!selected || busy || selected?.employeeStatus === 'Active'}
              onClick={() => void handleActivate()}
            >
              <Power size={15} />
              Activate
            </button>
            <button
              type="button"
              className="btn btn-outline-warning d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected?.employeeStatus === 'Inactive'}
              onClick={() => void handleDeactivate()}
            >
              <PowerOff size={15} />
              Deactivate
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={openView}
            >
              <Eye size={15} />
              View
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
              disabled={!selected}
              onClick={() => void handleGroups()}
            >
              <Link2 size={15} />
              Groups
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



