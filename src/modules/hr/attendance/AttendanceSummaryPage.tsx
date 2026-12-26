/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description Attendance summary in the compact report register layout.
 */
import {
  BarChart3,
  CalendarPlus,
  FileDown,
  FileSpreadsheet,
  LayoutGrid,
  MessageCircle,
  RotateCcw,
  Search,
  Table2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { attendanceApi, type SummaryResult } from '../../../services/attendanceService';
import { exportReportExcel, exportReportPdf, sendReportWhatsApp, type ReportExportInput } from '../../reports/enrollments/reportExport';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import { SecuritySearch } from '../../userAccess/securityShared';
import {
  BranchDepartmentFilters,
  ENTRY_PATH,
  localToday,
  monthLabel,
  STATUS_META,
  StatusLegend,
  useAttendanceLookups,
} from './attendanceShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/report-page.css';
import '../../../styles/attendance.css';

type Filters = { month: string; branchId: string; department: string; search: string };
type View = 'totals' | 'calendar';

const VIEW_KEY = 'chitsolution-attendance-summary-view';
const defaultFilters = (): Filters => ({ month: localToday().slice(0, 7), branchId: '', department: '', search: '' });
const percentTone = (value: number | null) =>
  value === null ? 'none' : value >= 90 ? 'good' : value >= 75 ? 'fair' : 'poor';

/**
 * @description Attendance summary page
 */
export default function AttendanceSummaryPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canMark = can('/hr/attendance/attendance-entry', 'add') || can('/hr/attendance/attendance-entry', 'edit');
  const { branches, departments } = useAttendanceLookups();
  const [filters, setFilters] = useState<Filters>(defaultFilters());
  const [applied, setApplied] = useState<Filters>(defaultFilters());
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === 'calendar' ? 'calendar' : 'totals'));

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await attendanceApi.summary(applied.month, applied));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load the attendance summary.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    void load();
  }, [load]);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const apply = () => setApplied({ ...filters, search: filters.search.trim() });
  const resetFilters = () => {
    const fresh = defaultFilters();
    setFilters(fresh);
    setApplied(fresh);
  };

  const rows = useMemo(() => result?.data ?? [], [result]);
  const totals = result?.summary.totals;
  const period = monthLabel(applied.month);
  const todayDay = applied.month === localToday().slice(0, 7) ? Number(localToday().slice(8, 10)) : 0;

  const buildExport = (): ReportExportInput => ({
    title: 'Attendance Summary',
    fileName: `attendance-summary-${applied.month}`,
    orientation: 'landscape',
    meta: [
      ['Month', period],
      ['Branch', branches.find((branch) => String(branch.branchID) === applied.branchId)?.branchName ?? 'All branches'],
      ['Department', applied.department || 'All'],
    ],
    columns: [
      { header: 'S.No', align: 'center' },
      { header: 'Emp Code' },
      { header: 'Employee' },
      { header: 'Department' },
      { header: 'Present', align: 'center' },
      { header: 'Late', align: 'center' },
      { header: 'Half Day', align: 'center' },
      { header: 'Absent', align: 'center' },
      { header: 'Leave', align: 'center' },
      { header: 'On Duty', align: 'center' },
      { header: 'Week Off', align: 'center' },
      { header: 'Holiday', align: 'center' },
      { header: 'Not Marked', align: 'center' },
      { header: 'Payable Days', align: 'center' },
      { header: 'Hours', align: 'center' },
      { header: 'Attendance %', align: 'center' },
    ],
    rows: rows.map((row, index) => [
      index + 1,
      row.employeeCode ?? '—',
      row.fullName ?? '—',
      row.department ?? '—',
      row.counts.Present,
      row.counts.Late,
      row.counts['Half Day'],
      row.counts.Absent,
      row.counts.Leave,
      row.counts['On Duty'],
      row.counts['Week Off'],
      row.counts.Holiday,
      row.unmarked,
      row.payableDays,
      row.workHours,
      row.attendancePercent === null ? '—' : `${row.attendancePercent}%`,
    ]),
  });

  const runExport = (kind: 'pdf' | 'excel' | 'whatsapp') => {
    if (!rows.length) {
      showNotification('Export', 'No employees to export.', 'warning');
      return;
    }
    const input = buildExport();
    if (kind === 'whatsapp') sendReportWhatsApp(input);
    else if (kind === 'pdf') exportReportPdf(input);
    else exportReportExcel(input);
  };

  return (
    <div className="emp-list-page rpt-page sec-log-page att-page">
      <PageHeader
        title="Attendance Summary"
        icon={BarChart3}
        actions={
          canMark ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => navigate(ENTRY_PATH)}>
            <CalendarPlus size={15} />
            Mark Attendance
          </button>
          ) : null
        }
      />

      <ReportCard className="d-print-none">
        <div className="sec-log-filters">
          <label>
            <span>Month</span>
            <input
              id="att-month"
              type="month"
              className="form-control"
              value={filters.month}
              max={localToday().slice(0, 7)}
              onChange={(event) => setFilter('month', event.target.value || localToday().slice(0, 7))}
            />
          </label>
          <BranchDepartmentFilters
            compact
            branches={branches}
            departments={departments}
            branchId={filters.branchId}
            department={filters.department}
            onBranch={(value) => setFilter('branchId', value)}
            onDepartment={(value) => setFilter('department', value)}
          />
          <label className="sec-log-search">
            <span>Search</span>
            <SecuritySearch
              value={filters.search}
              placeholder="Search"
              onChange={(value) => setFilter('search', value)}
              onSubmit={apply}
            />
          </label>
        </div>
        <div className="rpt-actions">
          <div className="rpt-actions-nav">
            <button type="button" className="btn btn-light rpt-btn" onClick={resetFilters}>
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
          <div className="rpt-actions-main">
            <div className="sec-view-toggle" role="group" aria-label="View">
              <button type="button" className={view === 'totals' ? 'is-active' : ''} aria-pressed={view === 'totals'} title="Totals" onClick={() => setView('totals')}>
                <Table2 size={15} />
              </button>
              <button type="button" className={view === 'calendar' ? 'is-active' : ''} aria-pressed={view === 'calendar'} title="Day-wise calendar" onClick={() => setView('calendar')}>
                <LayoutGrid size={15} />
              </button>
            </div>
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={!rows.length} onClick={() => runExport('excel')}>
              <FileSpreadsheet size={15} />
              Excel
            </button>
            <button type="button" className="btn btn-outline-danger rpt-btn" disabled={!rows.length} onClick={() => runExport('pdf')}>
              <FileDown size={15} />
              PDF
            </button>
            <button type="button" className="btn btn-outline-success rpt-btn" disabled={!rows.length} onClick={() => runExport('whatsapp')}>
              <MessageCircle size={15} />
              WhatsApp
            </button>
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={apply} disabled={loading}>
              {loading ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Search size={15} />}
              Generate
            </button>
          </div>
        </div>
      </ReportCard>

      <ReportCard>
        <div className="rpt-stats">
          <ReportStat label="Employees" value={result?.summary.employees ?? 0} tone="primary" />
          <ReportStat
            label="Avg Attendance"
            value={result?.summary.averageAttendance === null || !result ? '—' : `${result.summary.averageAttendance}%`}
            tone="success"
          />
          <ReportStat label="Present Days" value={totals ? totals.Present + totals.Late + totals['On Duty'] : 0} tone="success" />
          <ReportStat label="Half Days" value={totals?.['Half Day'] ?? 0} />
          <ReportStat label="Absent Days" value={totals?.Absent ?? 0} tone="warning" />
          <ReportStat label="Leave Days" value={totals?.Leave ?? 0} />
          <ReportStat label="Not Marked" value={result?.summary.unmarked ?? 0} tone="warning" />
        </div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {view === 'calendar' ? <StatusLegend /> : null}

        {view === 'totals' || loading || !rows.length ? (
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle text-nowrap">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Employee</th>
                  <th className="text-center" title="Present">P</th>
                  <th className="text-center" title="Late">LT</th>
                  <th className="text-center" title="Half Day">HD</th>
                  <th className="text-center" title="Absent">A</th>
                  <th className="text-center" title="Leave">LV</th>
                  <th className="text-center" title="On Duty">OD</th>
                  <th className="text-center" title="Week Off / Holiday">WO/HO</th>
                  <th className="text-center">Not Marked</th>
                  <th className="text-center">Payable Days</th>
                  <th className="text-center">Hours</th>
                  <th>Attendance</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={13}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No employees for these filters."
                />
                {!loading
                  ? rows.map((row, index) => (
                      <tr key={row.userID}>
                        <td>{index + 1}</td>
                        <td>
                          <span className="fw-semibold">{row.fullName || '—'}</span>
                          <span className="sec-sub">
                            <span className="sec-code">{row.employeeCode || `ID-${row.userID}`}</span>
                            {row.department ? ` · ${row.department}` : ''}
                          </span>
                        </td>
                        <td className="text-center">{row.counts.Present}</td>
                        <td className="text-center">{row.counts.Late}</td>
                        <td className="text-center">{row.counts['Half Day']}</td>
                        <td className={`text-center${row.counts.Absent ? ' text-danger fw-semibold' : ''}`}>{row.counts.Absent}</td>
                        <td className="text-center">{row.counts.Leave}</td>
                        <td className="text-center">{row.counts['On Duty']}</td>
                        <td className="text-center">{row.counts['Week Off'] + row.counts.Holiday}</td>
                        <td className={`text-center${row.unmarked ? ' text-warning fw-semibold' : ''}`}>{row.unmarked}</td>
                        <td className="text-center fw-semibold">{row.payableDays}</td>
                        <td className="text-center">{row.workHours || '—'}</td>
                        <td>
                          <div className={`att-meter att-meter--${percentTone(row.attendancePercent)}`}>
                            <span className="att-meter-bar">
                              <span style={{ width: `${row.attendancePercent ?? 0}%` }} />
                            </span>
                            <span className="att-meter-value">{row.attendancePercent === null ? '—' : `${row.attendancePercent}%`}</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  : null}
              </tbody>
              {!loading && rows.length && totals ? (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Total ({rows.length} employees)</td>
                    <td className="text-center">{totals.Present}</td>
                    <td className="text-center">{totals.Late}</td>
                    <td className="text-center">{totals['Half Day']}</td>
                    <td className="text-center">{totals.Absent}</td>
                    <td className="text-center">{totals.Leave}</td>
                    <td className="text-center">{totals['On Duty']}</td>
                    <td className="text-center">{totals['Week Off'] + totals.Holiday}</td>
                    <td className="text-center">{result?.summary.unmarked ?? 0}</td>
                    <td className="text-center">{Math.round(rows.reduce((sum, row) => sum + row.payableDays, 0) * 10) / 10}</td>
                    <td className="text-center">{Math.round(rows.reduce((sum, row) => sum + row.workHours, 0) * 10) / 10}</td>
                    <td>{result?.summary.averageAttendance === null ? '—' : `${result?.summary.averageAttendance}% avg`}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        ) : (
          <div className="att-calendar-wrap">
            <table className="att-calendar">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th className="att-cal-name">Employee</th>
                  {result?.weekdays.map((weekday, index) => (
                    <th
                      key={index}
                      className={`${weekday === 'Su' ? 'is-sunday' : ''}${index + 1 === todayDay ? ' is-today' : ''}`}
                    >
                      <span>{index + 1}</span>
                      <small>{weekday}</small>
                    </th>
                  ))}
                  <th className="att-cal-total">Payable</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={row.userID}>
                      <td className="is-center">{rowIndex + 1}</td>
                    <td className="att-cal-name">
                      <span className="fw-semibold">{row.fullName || '—'}</span>
                      <span className="sec-sub">{row.employeeCode || `ID-${row.userID}`}</span>
                    </td>
                    {row.days.map((status, index) => {
                      const future = result ? index + 1 > result.lastCountedDay : false;
                      return (
                        <td key={index} title={status ?? (future ? '' : 'Not marked')}>
                          {status ? (
                            <span className={`att-code att-code--${STATUS_META[status].tone} is-on`}>{STATUS_META[status].code}</span>
                          ) : (
                            <span className={`att-cal-empty${future ? ' is-future' : ''}`}>{future ? '' : '·'}</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="att-cal-total fw-semibold">{row.payableDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>
    </div>
  );
}
