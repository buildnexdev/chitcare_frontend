import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type AreaWiseMemberRow,
  type EnrollmentReportLookups,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/area-wise-member-list';

export default function AreaWiseMemberListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [groupChoice, setGroupChoice] = useState('Both');
  const [addressPrint, setAddressPrint] = useState(false);
  const [rows, setRows] = useState<AreaWiseMemberRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await enrollmentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void enrollmentReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setAreaId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchAreas = useMemo(
    () => (lookups?.areas ?? []).filter((a) => String(a.branchId) === branchId),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !areaId) {
      setError('Branch and Area are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.areaWiseMembers({
        branchId: Number(branchId),
        areaId: Number(areaId),
        dateRange,
        groupChoice,
        addressPrint: addressPrint ? 1 : 0,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate area wise member list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const colSpan = addressPrint ? 7 : 6;

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Area Wise Member List"
        description="Reports → Enrolments → Area Members list"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Area Wise Members List">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Area
            </label>
            <select
              className="form-select"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
            >
              <option value="">Select</option>
              {branchAreas.map((a) => (
                <option key={a.areaId} value={a.areaId}>
                  {a.areaName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {(lookups?.dateRanges ?? ['All']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Groups</label>
            <div className="d-flex flex-wrap gap-3">
              {(lookups?.groupChoices ?? ['Running', 'Closed', 'Both']).map((choice) => (
                <label key={choice} className="form-check mb-0">
                  <input
                    type="radio"
                    className="form-check-input"
                    checked={groupChoice === choice}
                    onChange={() => setGroupChoice(choice)}
                  />
                  <span className="form-check-label ms-1">{choice}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-md-3">
            <div className="form-check">
              <input
                id="areaAddressPrint"
                type="checkbox"
                className="form-check-input"
                checked={addressPrint}
                onChange={(e) => setAddressPrint(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="areaAddressPrint">
                Address Print
              </label>
            </div>
          </div>
        </div>

        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title="Area Wise Members List">
          <div className="table-responsive">
            <table className="table table-bordered table-sm table-striped align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>S.NO.</th>
                  <th>GroupName</th>
                  <th>ChitNo</th>
                  <th>SubName</th>
                  <th>EnlDate</th>
                  <th>Position</th>
                  {addressPrint ? <th>Address</th> : null}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={colSpan} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={colSpan} className="text-center text-muted py-3">
                      No members found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.groupName}-${row.chitNo}-${row.sno}`}>
                      <td>{row.sno}</td>
                      <td>{row.groupName}</td>
                      <td>{row.chitNo}</td>
                      <td>{row.subName}</td>
                      <td>{formatDate(row.enrolDate)}</td>
                      <td>{row.position || ''}</td>
                      {addressPrint ? <td>{row.address || ''}</td> : null}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
