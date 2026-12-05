import { Eye, Pencil, Plus, Power, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../services/apiClient';
import { unwrapApiData } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  advocateApi,
  type AdvocateRecord,
} from '../../../services/advocateService';
import '../../../styles/employee-list.css';

const LIST_PATH = '/suite-file-masters/advocates';

type PlaceCityOption = { cityId: number; cityName: string };

const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10) : '-';

export default function AdvocatePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<AdvocateRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [cities, setCities] = useState<PlaceCityOption[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterCityId, setFilterCityId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [applied, setApplied] = useState({
    branchId: '',
    cityId: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const loadBranches = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 100 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
  }, []);

  const loadCities = useCallback(async () => {
    try {
      const response = await api.get('/places/cities', {
        params: { page: 1, pageSize: 500, status: 'Active' },
      });
      const payload = unwrapApiData<{
        data: Array<{ cityId: number; cityName: string }>;
      }>(response.data);
      setCities(payload.data ?? []);
      setCityDropdown(true);
    } catch {
      setCities([]);
      setCityDropdown(false);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    if (!applied.branchId) {
      setRecords([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await advocateApi.list({
        page,
        pageSize,
        search: query || undefined,
        branchId: Number(applied.branchId),
        cityId: applied.cityId ? Number(applied.cityId) : undefined,
        status: applied.status || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load advocates.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query, applied]);

  useEffect(() => {
    void loadBranches();
    void loadCities();
  }, [loadBranches, loadCities]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const applyFilters = () => {
    if (!filterBranchId) {
      setError('Select a branch to list advocates.');
      return;
    }
    setError(null);
    setPage(1);
    setQuery(search.trim());
    setApplied({
      branchId: filterBranchId,
      cityId: filterCityId,
      status: filterStatus,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo,
    });
  };

  const handleDeactivate = async (record: AdvocateRecord) => {
    if (record.status === 'Inactive') return;
    if (!window.confirm(`Deactivate advocate "${record.advocateName}"?`)) return;
    try {
      await advocateApi.deactivate(record.advocateId);
      await loadRecords();
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to deactivate advocate.'
      );
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Advocates</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Appointed legal advocates</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
            title="New Advocate"
            aria-label="New Advocate"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="role-table-wrap p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-2">
            <label className="form-label small mb-1">
              Branch <span className="text-danger">*</span>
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
          <div className="col-md-2">
            <label className="form-label small mb-1">Search</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Search size={14} />
              </span>
              <input
                className="form-control"
                placeholder="Code, name..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters();
                }}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">City</label>
            <select
              className="form-select"
              value={filterCityId}
              onChange={(event) => setFilterCityId(event.target.value)}
              disabled={!cityDropdown}
            >
              <option value="">All</option>
              {cities.map((city) => (
                <option key={city.cityId} value={String(city.cityId)}>
                  {city.cityName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Created From</label>
            <input
              type="date"
              className="form-control"
              value={filterDateFrom}
              onChange={(event) => setFilterDateFrom(event.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Created To</label>
            <input
              type="date"
              className="form-control"
              value={filterDateTo}
              onChange={(event) => setFilterDateTo(event.target.value)}
            />
          </div>
          <div className="col-12">
            <button type="button" className="btn btn-primary" onClick={applyFilters}>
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
                <th>Code</th>
                <th>Name</th>
                <th>Short</th>
                <th>Appointment</th>
                <th>Branch</th>
                <th>City</th>
                <th>Created Date</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!applied.branchId ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    Select a branch and click Apply to load advocates.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    Loading advocates...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-muted py-4">
                    No advocates found.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.advocateId}>
                    <td className="fw-semibold">{record.advocateCode}</td>
                    <td>{record.advocateName}</td>
                    <td>{record.advocateShort}</td>
                    <td>{formatDate(record.appointmentDate)}</td>
                    <td>{record.branchName || '-'}</td>
                    <td>{record.cityName || '-'}</td>
                    <td>{formatDate(record.createdAt)}</td>
                    <td>
                      <span
                        className={`badge ${
                          record.status === 'Active' ? 'text-bg-success' : 'text-bg-secondary'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          title="View"
                          onClick={() =>
                            navigate(`${LIST_PATH}/edit/${record.advocateId}?view=1`)
                          }
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          title="Edit"
                          onClick={() => navigate(`${LIST_PATH}/edit/${record.advocateId}`)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete"
                          disabled={record.status === 'Inactive'}
                          onClick={() => void handleDeactivate(record)}
                        >
                          <Power size={14} />
                        </button>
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
          Showing {records.length} of {total} advocates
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
    </div>
  );
}