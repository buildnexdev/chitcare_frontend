import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type DailyRegisterRow,
  type EnrollmentReportLookups,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/daily-enroll-report-register';

export default function DailyEnrollmentRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [reportOrder, setReportOrder] = useState('Group');
  const [reportChoice, setReportChoice] = useState('Summary');
  const [groupStatus, setGroupStatus] = useState('All');
  const [otherBranch, setOtherBranch] = useState(false);
  const [rows, setRows] = useState<DailyRegisterRow[]>([]);
  const [totals, setTotals] = useState({
    chitValue: 0,
    requiredMembers: 0,
    previousEnrol: 0,
    currentEnrol: 0,
    totalEnrol: 0,
    vacant: 0,
  });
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

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    if (!date) {
      setError('Date is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.dailyRegister({
        branchId: Number(branchId),
        date,
        reportOrder,
        reportChoice,
        groupStatus,
        otherBranchEnrollments: otherBranch ? 1 : 0,
      });
      setRows(result.data ?? []);
      setTotals(
        result.totals ?? {
          chitValue: 0,
          requiredMembers: 0,
          previousEnrol: 0,
          currentEnrol: 0,
          totalEnrol: 0,
          vacant: 0,
        }
      );
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate daily enroll register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Daily Enroll Report Register"
        description="Reports → Enrolments → Daily Enroll Report Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Daily Enrollment Register Report">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <select
              className="form-select"
              value={reportOrder}
              onChange={(e) => setReportOrder(e.target.value)}
            >
              {(lookups?.reportOrders ?? ['Group']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">Report Choice</label>
            <select
              className="form-select"
              value={reportChoice}
              onChange={(e) => setReportChoice(e.target.value)}
            >
              {(lookups?.reportChoices ?? ['Summary']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small mb-1">Group Status</label>
            <select
              className="form-select"
              value={groupStatus}
              onChange={(e) => setGroupStatus(e.target.value)}
            >
              {(lookups?.groupStatuses ?? ['All']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6 d-flex align-items-end">
            <div className="form-check">
              <input
                id="otherBranch"
                type="checkbox"
                className="form-check-input"
                checked={otherBranch}
                onChange={(e) => setOtherBranch(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="otherBranch">
                Other Branch Enrollments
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
        <ReportCard title="Report Result">
          <div className="small text-muted mb-2">
            Branch: <strong>{branchName || '—'}</strong> · Date:{' '}
            <strong>{formatDate(date)}</strong>
          </div>
          <div className="table-responsive">
            <table className="table table-bordered table-sm align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Group</th>
                  <th className="text-end">ChitValue</th>
                  <th>ByeLaw Date</th>
                  <th className="text-end">Required Members</th>
                  <th className="text-end">Previous Enrol</th>
                  <th className="text-end">Current Enrol</th>
                  <th className="text-end">Total Enrol</th>
                  <th className="text-end">Vacant</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-3 text-muted">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.groupId}>
                      <td>{row.group}</td>
                      <td className="text-end">{money(row.chitValue)}</td>
                      <td>{formatDate(row.byeLawDate)}</td>
                      <td className="text-end">{row.requiredMembers}</td>
                      <td className="text-end">{row.previousEnrol}</td>
                      <td className="text-end">{row.currentEnrol}</td>
                      <td className="text-end">{row.totalEnrol}</td>
                      <td className="text-end">{row.vacant}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 ? (
                <tfoot>
                  <tr className="fw-semibold">
                    <td>G. Total</td>
                    <td className="text-end">{money(totals.chitValue)}</td>
                    <td />
                    <td className="text-end">{totals.requiredMembers}</td>
                    <td className="text-end">{totals.previousEnrol}</td>
                    <td className="text-end">{totals.currentEnrol}</td>
                    <td className="text-end">{totals.totalEnrol}</td>
                    <td className="text-end">{totals.vacant}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
