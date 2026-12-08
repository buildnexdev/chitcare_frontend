import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeCityApi, type PlaceCityRecord } from '../../../services/placeService';
import { usePlaceHierarchyLookups } from '../usePlaceHierarchyLookups';
import { PlaceRowActions, PlaceSearchBar } from '../placeListShared';
import '../../../styles/employee-list.css';

const LIST_PATH = '/places/cities';

export default function CityPage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<PlaceCityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterCountryId, setFilterCountryId] = useState('');
  const [filterStateId, setFilterStateId] = useState('');
  const [filterDistrictId, setFilterDistrictId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  const { countries } = usePlaceHierarchyLookups('city', {
    countryId: filterCountryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });
  const { states: filterStates, districts: filterDistricts } = usePlaceHierarchyLookups('city', {
    countryId: filterCountryId,
    stateId: filterStateId,
    districtId: '',
    cityId: '',
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await placeCityApi.list({
        page,
        pageSize,
        search: query || undefined,
        countryId: filterCountryId ? Number(filterCountryId) : undefined,
        stateId: filterStateId ? Number(filterStateId) : undefined,
        districtId: filterDistrictId ? Number(filterDistrictId) : undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load cities.'
      );
    } finally {
      setLoading(false);
    }
  }, [filterCountryId, filterDistrictId, filterStateId, page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Cities</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Geo master — cities / towns</p>
        </div>
        <div className="page-header-actions flex-wrap">
          <select
            className="form-select"
            style={{ maxWidth: 140 }}
            value={filterCountryId}
            onChange={(e) => {
              setFilterCountryId(e.target.value);
              setFilterStateId('');
              setFilterDistrictId('');
              setPage(1);
            }}
          >
            <option value="">All countries</option>
            {countries.map((c) => (
              <option key={c.countryId} value={c.countryId}>
                {c.countryName}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ maxWidth: 140 }}
            value={filterStateId}
            onChange={(e) => {
              setFilterStateId(e.target.value);
              setFilterDistrictId('');
              setPage(1);
            }}
            disabled={!filterCountryId}
          >
            <option value="">All states</option>
            {filterStates.map((s) => (
              <option key={s.stateId} value={s.stateId}>
                {s.stateName}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ maxWidth: 140 }}
            value={filterDistrictId}
            onChange={(e) => {
              setFilterDistrictId(e.target.value);
              setPage(1);
            }}
            disabled={!filterStateId}
          >
            <option value="">All districts</option>
            {filterDistricts.map((d) => (
              <option key={d.districtId} value={d.districtId}>
                {d.districtName}
              </option>
            ))}
          </select>
          <PlaceSearchBar
            search={search}
            setSearch={setSearch}
            placeholder="Search cities..."
            onSearch={() => {
              setPage(1);
              setQuery(search.trim());
            }}
          />
          <button
            type="button"
            className="btn btn-primary page-add-icon-btn"
            onClick={() => navigate(`${LIST_PATH}/add`)}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="role-table-wrap">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>District</th>
              <th>Pincode</th>
              <th>Routes</th>
              <th>Areas</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center text-muted py-4">
                  <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center text-muted py-4">
                  No cities found.
                </td>
              </tr>
            ) : (
              records.map((row) => (
                <tr key={row.cityId}>
                  <td className="fw-semibold">{row.cityCode}</td>
                  <td>{row.cityName}</td>
                  <td>{row.districtName}</td>
                  <td>{row.pincode || '-'}</td>
                  <td>{row.routeCount}</td>
                  <td>{row.areaCount}</td>
                  <td>
                    <span
                      className={`badge ${row.status === 'Active' ? 'text-bg-success' : 'text-bg-secondary'}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>
                    <PlaceRowActions
                      inactive={row.status === 'Inactive'}
                      onView={() => navigate(`${LIST_PATH}/edit/${row.cityId}?view=1`)}
                      onEdit={() => navigate(`${LIST_PATH}/edit/${row.cityId}`)}
                      onDeactivate={async () => {
                        if (!window.confirm(`Deactivate "${row.cityName}"?`)) return;
                        await placeCityApi.patchStatus(row.cityId, 'Inactive');
                        await loadRecords();
                      }}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="text-muted small">
          Showing {records.length} of {total}
        </span>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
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
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
