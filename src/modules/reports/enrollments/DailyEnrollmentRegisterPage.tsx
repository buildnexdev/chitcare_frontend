/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the daily enrollment register page for the reports enrollments.
 */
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
import { CalendarDays, ClipboardList, SlidersHorizontal } from 'lucide-react';
import { exportReportExcel, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  todayIso,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/daily-enroll-report-register';

/*
 * This function is used to define the DailyEnrollmentRegisterPage type.
*/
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

  const exportInput = (): ReportExportInput => ({
    title: 'Daily Enrollment Register Report',
    fileName: `daily-enroll-register-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
      ['Order', reportOrder],
      ['Choice', reportChoice],
      ['Group Status', groupStatus],
    ],
    columns: [
      { header: 'Group' },
      { header: 'Chit Value', align: 'right' },
      { header: 'Bye-Law Date' },
      { header: 'Required', align: 'right' },
      { header: 'Previous Enrol', align: 'right' },
      { header: 'Current Enrol', align: 'right' },
      { header: 'Total Enrol', align: 'right' },
      { header: 'Vacant', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.group,
      money(row.chitValue),
      formatDate(row.byeLawDate),
      row.requiredMembers,
      row.previousEnrol,
      row.currentEnrol,
      row.totalEnrol,
      row.vacant,
    ]),
    footer: [
      'G. Total',
      money(totals.chitValue),
      '',
      totals.requiredMembers,
      totals.previousEnrol,
      totals.currentEnrol,
      totals.totalEnrol,
      totals.vacant,
    ],
  });

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Daily Enroll Report Register"
        description="Group-wise enrollment position for a branch on a selected date."
        icon={CalendarDays}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, date and options, then generate the register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Options</label>
            <label className="rpt-toggle" htmlFor="otherBranch">
              <input
                id="otherBranch"
                type="checkbox"
                role="switch"
                className="form-check-input"
                checked={otherBranch}
                onChange={(e) => setOtherBranch(e.target.checked)}
              />
              <span>Include other branch enrollments</span>
            </label>
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title="Daily Enrollment Register Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Date{' '}
              <strong>{formatDate(date)}</strong> · {reportOrder} order · {reportChoice}
            </>
          }
          icon={ClipboardList}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Groups" value={rows.length} />
              <ReportStat label="Chit Value" value={money(totals.chitValue)} tone="primary" />
              <ReportStat label="Required Members" value={totals.requiredMembers} />
              <ReportStat label="Current Enrol" value={totals.currentEnrol} tone="primary" />
              <ReportStat label="Total Enrol" value={totals.totalEnrol} tone="success" />
              <ReportStat label="Vacant" value={totals.vacant} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th>Group</th>
                  <th className="text-end">Chit Value</th>
                  <th>Bye-Law Date</th>
                  <th className="text-end">Required</th>
                  <th className="text-end">Previous Enrol</th>
                  <th className="text-end">Current Enrol</th>
                  <th className="text-end">Total Enrol</th>
                  <th className="text-end">Vacant</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="rpt-empty">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="rpt-empty">
                      No enrollments found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.groupId}>
                      <td className="fw-semibold">{row.group}</td>
                      <td className="text-end">{money(row.chitValue)}</td>
                      <td>{formatDate(row.byeLawDate)}</td>
                      <td className="text-end">{row.requiredMembers}</td>
                      <td className="text-end">{row.previousEnrol}</td>
                      <td className="text-end">{row.currentEnrol}</td>
                      <td className="text-end">{row.totalEnrol}</td>
                      <td className="text-end">
                        <span
                          className={`rpt-pill ${row.vacant > 0 ? 'rpt-pill--warning' : 'rpt-pill--success'}`}
                        >
                          {row.vacant}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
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
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the daily enrollment register." />
      )}
    </div>
  );
}
