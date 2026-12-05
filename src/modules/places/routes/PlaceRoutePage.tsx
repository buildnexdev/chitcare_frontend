import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeRouteApi, type PlaceRouteRecord } from '../../../services/placeService';
import { PlaceRowActions, PlaceSearchBar } from '../placeListShared';
import '../../../styles/employee-list.css';

const LIST_PATH = '/places/routes';

export default function PlaceRoutePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<PlaceRouteRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await placeRouteApi.list({
        page,
        pageSize,
        search: query || undefined,
      });
      setRecords(result.data);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??
          'Unable to load routes.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="page-header-row">
        <div className="page-header-copy">
          <h2 className="h4 mb-0">Place Routes</h2>
          <span className="page-header-sep">·</span>
          <p className="text-muted mb-0 page-header-sub">Collection / service routes within cities</p>
        </div>
        <div className="page-header-actions">
          <PlaceSearchBar
            search={search}
            setSearch={setSearch}
            placeholder="Search routes..."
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
              <th>City</th>
              <th>Areas</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  Loading...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  No routes found.
                </td>
              </tr>
            ) : (
              records.map((row) => (
                <tr key={row.routeId}>
                  <td className="fw-semibold">{row.routeCode}</td>
                  <td>{row.routeName}</td>
                  <td>{row.cityName}</td>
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
                      onView={() => navigate(`${LIST_PATH}/edit/${row.routeId}?view=1`)}
                      onEdit={() => navigate(`${LIST_PATH}/edit/${row.routeId}`)}
                      onDeactivate={async () => {
                        if (!window.confirm(`Deactivate "${row.routeName}"?`)) return;
                        await placeRouteApi.patchStatus(row.routeId, 'Inactive');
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
