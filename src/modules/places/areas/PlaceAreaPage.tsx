import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  placeAreaApi,
  placeRouteApi,
  type PlaceAreaRecord,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const LIST_PATH = '/places/areas';
const ENTRY_PATH = '/places/areas/add';

export default function PlaceAreaPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [routes, setRoutes] = useState<PlaceRouteRecord[]>([]);
  const [records, setRecords] = useState<PlaceAreaRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterRouteId, setFilterRouteId] = useState('');
  const [applied, setApplied] = useState({ branchId: '', routeId: '' });

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadRoutesForBranch = useCallback(async (branchId: string) => {
    if (!branchId) {
      setRoutes([]);
      return;
    }
    try {
      const result = await placeRouteApi.list({
        page: 1,
        pageSize: 500,
        status: 'Active',
        branchId: Number(branchId),
        includeNullBranch: true,
      });
      setRoutes(result.data ?? []);
    } catch {
      setRoutes([]);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId || !applied.routeId) {
      setRecords([]);
      setTotal(0);
      setSelectedId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await placeAreaApi.list({
        page,
        pageSize,
        status: 'Active',
        branchId: Number(applied.branchId),
        routeId: Number(applied.routeId),
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load areas.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void loadBranches();
  }, [loadBranches]);

  useEffect(() => {
    void loadRoutesForBranch(filterBranchId);
  }, [filterBranchId, loadRoutesForBranch]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.areaId === selectedId) ?? null;

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list areas.');
      return;
    }
    if (!filterRouteId) {
      setError('Select a route to list areas.');
      return;
    }
    setError(null);
    setPage(1);
    setApplied({ branchId: filterBranchId, routeId: filterRouteId });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterBranchId('');
    setFilterRouteId('');
    setApplied({ branchId: '', routeId: '' });
    setPage(1);
    setPageSize(25);
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${LIST_PATH}/edit/${selected.areaId}`);
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (selected.status === 'Inactive') return;
    if (!window.confirm(`Delete area "${selected.areaName}"?`)) return;
    setBusy(true);
    try {
      await placeAreaApi.remove(selected.areaId);
      await loadRecords();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to delete area.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Areas List"
        description="Masters → Places → Area list"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Areas List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={filterBranchId}
              onChange={(event) => {
                setFilterBranchId(event.target.value);
                setFilterRouteId('');
              }}
            >
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>
                  {branch.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Route
            </label>
            <select
              className="form-select"
              value={filterRouteId}
              onChange={(event) => setFilterRouteId(event.target.value)}
              disabled={!filterBranchId}
            >
              <option value="">Select route</option>
              {routes.map((route) => (
                <option key={route.routeId} value={String(route.routeId)}>
                  {route.routeName}
                </option>
              ))}
            </select>
          </div>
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
                <th>Route Name</th>
                <th>Area Name</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId || !applied.routeId ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    Select branch and route, then click View to load areas.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-4">
                    No areas found.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.areaId}
                    className={selectedId === row.areaId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.areaId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-area"
                        checked={selectedId === row.areaId}
                        onChange={() => setSelectedId(row.areaId)}
                        aria-label={`Select ${row.areaName}`}
                      />
                    </td>
                    <td>{row.routeName || '—'}</td>
                    <td>{row.areaName}</td>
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
              className="btn btn-outline-danger d-inline-flex align-items-center gap-2"
              disabled={!selected || busy || selected.status === 'Inactive'}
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
