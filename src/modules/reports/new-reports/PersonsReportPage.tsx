import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { ReportActions, ReportCard } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/persons-report';

const DEFAULT_TYPES = ['Member', 'Agent', 'Guarantor', 'Staff'];

export default function PersonsReportPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [types, setTypes] = useState<string[]>(DEFAULT_TYPES);
  const [rows, setRows] = useState<
    Array<{
      personName: string;
      address: string;
      code: string;
      soDo: string;
      phone: string;
      activity: string;
    }>
  >([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const toggleType = (type: string) => {
    setTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const generate = async () => {
    setError(null);
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.personsReport({
        ...(branchId ? { branchId: Number(branchId) } : {}),
        dateRange,
        types: types.length === DEFAULT_TYPES.length ? 'All' : types.join(','),
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate persons report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Persons Report"
        description="Reports → New Reports → Persons Report"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Persons Report">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">Branch</label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">All</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-2">
          <span className="small fw-semibold d-block mb-1">Person Types</span>
          {(lookups?.personTypes ?? DEFAULT_TYPES).map((type) => (
            <label key={type} className="form-check form-check-inline small">
              <input
                className="form-check-input"
                type="checkbox"
                checked={types.includes(type)}
                onChange={() => toggleType(type)}
              />
              <span className="form-check-label">{type}</span>
            </label>
          ))}
        </div>
        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>
      {generated ? (
        <ReportCard title="Persons Report">
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>Name</th>
                    <th>Address</th>
                    <th>Code</th>
                    <th>S/O or D/O</th>
                    <th>Phone</th>
                    <th>M/A/G/S</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row, idx) => (
                      <tr key={`${row.code}-${idx}`}>
                        <td>{row.personName}</td>
                        <td>{row.address}</td>
                        <td>{row.code}</td>
                        <td>{row.soDo}</td>
                        <td>{row.phone}</td>
                        <td className="text-center">{row.activity}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}