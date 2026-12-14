/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the attendance report page for the hr reports.
 */
import { CalendarCheck, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getApiMessage } from '../../../services/apiEnvelope';
import { ATTENDANCE_STATUSES } from '../../../services/attendanceService';
import { hrReportApi, type AttendanceReport } from '../../../services/hrReportService';
import { SecuritySearch } from '../../userAccess/securityShared';
import { BranchDepartmentFilters, dayCount, formatDate, localToday, useAttendanceLookups } from '../hrShared';
import HrReportShell from './HrReportShell';

/*
 * This function is used to define the monthStart type.
*/
const monthStart = () => `${localToday().slice(0, 7)}-01`;

/*
 * This function is used to define the AttendanceReportPage type.
*/
export default function AttendanceReportPage() {
  const { branches, departments } = useAttendanceLookups();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(localToday());
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!from || !to) return;
    if (from > to) {
      setError('"From" date cannot be after "To" date.');
      setReport(null);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    hrReportApi
      .attendance({ from, to, branchId, department, search: applied })
      .then((result) => alive && setReport(result))
      .catch((err: unknown) => {
        if (!alive) return;
        setError(getApiMessage(err, 'Unable to load the attendance report.'));
        setReport(null);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [from, to, branchId, department, applied]);

  const rows = useMemo(
    () =>
      (report?.data ?? []).map((row) => [
        `${row.employeeCode ? `${row.employeeCode} · ` : ''}${row.fullName ?? ''}`,
        row.department ?? '',
        ...ATTENDANCE_STATUSES.map((status) => dayCount(row.counts[status] ?? 0)),
        row.marked,
        row.workHours ? row.workHours.toFixed(1) : '0.0',
        row.attendancePercent === null ? '' : `${row.attendancePercent}%`,
      ]),
    [report]
  );

  const totals = report?.summary.totals ?? {};

  return (
    <HrReportShell
      title="Attendance Report"
      description="Per-employee attendance count for any date range."
      icon={CalendarCheck}
      fileName="attendance-report"
      orientation="landscape"
      meta={[
        ['Period', `${formatDate(from)} to ${formatDate(to)}`],
        ['Branch', branches.find((b) => String(b.branchID) === branchId)?.branchName ?? 'All'],
        ['Department', department || 'All'],
        ['Employees', String(rows.length)],
      ]}
      resetKey={report}
      loading={loading}
      error={error}
      emptyText="No attendance records for this selection."
      stats={[
        { label: 'Employees', value: String(report?.summary.employees ?? 0), tone: 'primary' },
        { label: 'Present', value: dayCount(totals.Present ?? 0), tone: 'success' },
        { label: 'Late', value: dayCount(totals.Late ?? 0), tone: 'warning' },
        { label: 'Absent', value: dayCount(totals.Absent ?? 0) },
        { label: 'Leave', value: dayCount(totals.Leave ?? 0) },
      ]}
      columns={[
        { header: 'Employee' },
        { header: 'Department' },
        ...ATTENDANCE_STATUSES.map((status) => ({ header: status, align: 'right' as const })),
        { header: 'Marked', align: 'right' },
        { header: 'Hours', align: 'right' },
        { header: 'Attendance %', align: 'right' },
      ]}
      rows={rows}
      filters={
        <>
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="ar-from">From</label>
            <input id="ar-from" type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="ar-to">To</label>
            <input id="ar-to" type="date" className="form-control" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <BranchDepartmentFilters branches={branches} departments={departments} branchId={branchId} department={department} onBranch={setBranchId} onDepartment={setDepartment} col="col-xl-2 col-md-4 col-sm-6" />
          <div className="col-xl-3 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Name or code…" onChange={setSearch} onSubmit={() => setApplied(search.trim())} />
          </div>
          <div className="col-auto sec-filter-actions">
            <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" onClick={() => setApplied(search.trim())}>
              <Search size={15} />
              Search
            </button>
          </div>
        </>
      }
    />
  );
}
