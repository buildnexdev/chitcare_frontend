import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeStateApi, type PlaceStateRecord } from '../../../services/placeService';
import { usePlaceHierarchyLookups } from '../usePlaceHierarchyLookups';
import { PlaceRowActions, PlaceSearchBar } from '../placeListShared';
import '../../../styles/employee-list.css';

const LIST_PATH = '/places/states';

export default function StatePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<PlaceStateRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filterCountryId, setFilterCountryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  const { countries } = usePlaceHierarchyLookups('state', {
    countryId: filterCountryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await placeStateApi.list({
        page,
        pageSize,
        search: query || undefined,
        countryId: filterCountryId ? Number(filterCountryId) : undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load states.'
      );
    } finally {
      setLoading(false);
    }
  }, [filterCountryId, page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">States</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Geo master — states / provinces</p>
        </div>
        <div className="page-header-actions">
          <select
            className="form-select"
            style={{ maxWidth: 180 }}
            value={filterCountryId}
            onChange={(e) => {
              setFilterCountryId(e.target.value);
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
          <PlaceSearchBar
            search={search}
            setSearch={setSearch}
            placeholder="Search states..."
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
              <th>Country</th>
              <th>Districts</th>
              <th>Cities</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  Loading...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  No states found.
                </td>
              </tr>
            ) : (
              records.map((row) => (
                <tr key={row.stateId}>
                  <td className="fw-semibold">{row.stateCode}</td>
                  <td>{row.stateName}</td>
                  <td>{row.countryName}</td>
                  <td>{row.districtCount}</td>
                  <td>{row.cityCount}</td>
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
                      onView={() => navigate(`${LIST_PATH}/edit/${row.stateId}?view=1`)}
                      onEdit={() => navigate(`${LIST_PATH}/edit/${row.stateId}`)}
                      onDeactivate={async () => {
                        if (!window.confirm(`Deactivate "${row.stateName}"?`)) return;
                        await placeStateApi.patchStatus(row.stateId, 'Inactive');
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