import { Plus } from 'lucide-react';

import { useCallback, useEffect, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import {
  placeAreaApi,
  placeCityApi,
  type PlaceAreaRecord,
  type PlaceCityRecord,
} from '../../../services/placeService';

import { PlaceRowActions, PlaceSearchBar } from '../placeListShared';

import '../../../styles/employee-list.css';



const LIST_PATH = '/places/areas';



export default function PlaceAreaPage() {

  const navigate = useNavigate();

  const [records, setRecords] = useState<PlaceAreaRecord[]>([]);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');

  const [query, setQuery] = useState('');

  const [filterCityId, setFilterCityId] = useState('');

  const [cities, setCities] = useState<PlaceCityRecord[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const pageSize = 10;



  useEffect(() => {
    void (async () => {
      try {
        const result = await placeCityApi.list({ page: 1, pageSize: 500, status: 'Active' });
        setCities(result.data);
      } catch {
        setCities([]);
      }
    })();
  }, []);

  const loadRecords = useCallback(async () => {

    setLoading(true);

    setError(null);

    try {

      const result = await placeAreaApi.list({

        page,

        pageSize,

        search: query || undefined,

        cityId: filterCityId ? Number(filterCityId) : undefined,

      });

      setRecords(result.data);

      setTotal(result.total);

    } catch (err: unknown) {

      setError(

        ((err as { response?: { data?: { message?: string } } })?.response?.data?.message) ??

          'Unable to load place areas.'

      );

    } finally {

      setLoading(false);

    }

  }, [filterCityId, page, query]);



  useEffect(() => {

    void loadRecords();

  }, [loadRecords]);



  const totalPages = Math.max(1, Math.ceil(total / pageSize));



  return (

    <div>

      <div className="page-header-row">

        <div className="page-header-copy">

          <h2 className="h4 mb-0">Place Areas</h2>

          <span className="page-header-sep">·</span>

          <p className="text-muted mb-0 page-header-sub">Localities / wards under cities</p>

        </div>

        <div className="page-header-actions">

          <select

            className="form-select"

            style={{ maxWidth: 200 }}

            value={filterCityId}

            onChange={(e) => {

              setFilterCityId(e.target.value);

              setPage(1);

            }}

          >

            <option value="">All cities</option>

            {cities.map((c) => (

              <option key={c.cityId} value={c.cityId}>

                {c.cityName}

              </option>

            ))}

          </select>

          <PlaceSearchBar

            search={search}

            setSearch={setSearch}

            placeholder="Search areas..."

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

              <th>Route</th>

              <th>Pincode</th>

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

                  No place areas found.

                </td>

              </tr>

            ) : (

              records.map((row) => (

                <tr key={row.areaId}>

                  <td className="fw-semibold">{row.areaCode}</td>

                  <td>{row.areaName}</td>

                  <td>{row.cityName}</td>

                  <td>{row.routeName || '-'}</td>

                  <td>{row.pincode || '-'}</td>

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

                      onView={() => navigate(`${LIST_PATH}/edit/${row.areaId}?view=1`)}

                      onEdit={() => navigate(`${LIST_PATH}/edit/${row.areaId}`)}

                      onDeactivate={async () => {

                        if (!window.confirm(`Deactivate "${row.areaName}"?`)) return;

                        await placeAreaApi.patchStatus(row.areaId, 'Inactive');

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


