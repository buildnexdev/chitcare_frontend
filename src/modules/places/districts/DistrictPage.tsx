import { Pencil, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { placeDistrictApi, type PlaceDistrictRecord } from '../../../services/placeService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import { usePlaceHierarchyLookups } from '../usePlaceHierarchyLookups';
import '../../../styles/employee-list.css';

const LIST_PATH = '/places/districts';
const ENTRY_PATH = '/places/districts/add';

export default function DistrictPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(LIST_PATH);

  const [records, setRecords] = useState<PlaceDistrictRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [filterCountryId, setFilterCountryId] = useState('');
  const [filterStateId, setFilterStateId] = useState('');
  const [applied, setApplied] = useState({ countryId: '', stateId: '' });

  const { countries } = usePlaceHierarchyLookups('district', {
    countryId: filterCountryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });
  const { states: filterStates } = usePlaceHierarchyLookups('district', {
    countryId: filterCountryId,
    stateId: '',
    districtId: '',
    cityId: '',
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await placeDistrictApi.list({
        page,
        pageSize,
        status: 'Active',
        countryId: applied.countryId ? Number(applied.countryId) : undefined,
        stateId: applied.stateId ? Number(applied.stateId) : undefined,
      });
      setRecords(result.data ?? []);
      setTotal(result.total ?? 0);
      setSelectedId(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load districts.'));
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const selected = records.find((row) => row.districtId === selectedId) ?? null;

  const applyFilters = () => {
    setPage(1);
    setApplied({ countryId: filterCountryId, stateId: filterStateId });
  };

  const handleBack = () => {
    if (nav?.backTo) {
      navigate(nav.backTo);
      return;
    }
    setFilterCountryId('');
    setFilterStateId('');
    setApplied({ countryId: '', stateId: '' });
    setPage(1);
    setPageSize(25);
  };

  const openCreate = () => navigate(ENTRY_PATH);
  const openEdit = () => {
    if (!selected) return;
    navigate(`${LIST_PATH}/edit/${selected.districtId}`);
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Districts List"
        description="Masters → Places → Districts list"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h3 className="h6 mb-0 text-uppercase fw-bold">Districts List</h3>
          <div className="text-muted small">
            Showing Page {page} of {totalPages} Pages · Total Record(s): {total}
          </div>
        </div>

        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">Country</label>
            <select
              className="form-select"
              value={filterCountryId}
              onChange={(event) => {
                setFilterCountryId(event.target.value);
                setFilterStateId('');
              }}
            >
              <option value="">All countries</option>
              {countries.map((country) => (
                <option key={country.countryId} value={String(country.countryId)}>
                  {country.countryName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">State</label>
            <select
              className="form-select"
              value={filterStateId}
              onChange={(event) => setFilterStateId(event.target.value)}
              disabled={!filterCountryId}
            >
              <option value="">All states</option>
              {filterStates.map((state) => (
                <option key={state.stateId} value={String(state.stateId)}>
                  {state.stateName}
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
                <th>District Name</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={2} className="text-center text-muted py-4">
                    <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={2} className="text-center text-muted py-4">
                    No districts found.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.districtId}
                    className={selectedId === row.districtId ? 'table-primary' : undefined}
                    onClick={() => setSelectedId(row.districtId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td onClick={(event) => event.stopPropagation()}>
                      <input
                        type="radio"
                        name="selected-district"
                        checked={selectedId === row.districtId}
                        onChange={() => setSelectedId(row.districtId)}
                        aria-label={`Select ${row.districtName}`}
                      />
                    </td>
                    <td>{row.districtName}</td>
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
