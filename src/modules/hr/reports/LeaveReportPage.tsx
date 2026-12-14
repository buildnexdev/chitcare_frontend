/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave report page for the hr reports.
 */
import { CalendarOff, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getApiMessage } from '../../../services/apiEnvelope';
import { hrReportApi, type LeaveReport } from '../../../services/hrReportService';
import { leaveApi, LEAVE_STATUSES, type LeaveType } from '../../../services/leaveService';
import { SecuritySearch } from '../../userAccess/securityShared';
import { BranchDepartmentFilters, dayCount, formatDate, useAttendanceLookups } from '../hrShared';
import HrReportShell from './HrReportShell';

const today = new Date();
const yearStart = `${today.getFullYear()}-01-01`;
const yearEnd = `${today.getFullYear()}-12-31`;

/*
 * This function is used to define the LeaveReportPage type.
*/
export default function LeaveReportPage() {
  const { branches, departments } = useAttendanceLookups();
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(yearEnd);
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [report, setReport] = useState<LeaveReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    leaveApi
      .lookups()
      .then((lookups) => setTypes(lookups.leaveTypes))
      .catch(() => setTypes([]));
  }, []);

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
      .leave({ from, to, branchId, department, status, leaveTypeId, search: applied })
      .then((result) => alive && setReport(result))
      .catch((err: unknown) => {
        if (!alive) return;
        setError(getApiMessage(err, 'Unable to load the leave report.'));
        setReport(null);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [from, to, branchId, department, status, leaveTypeId, applied]);

  const rows = useMemo(
    () =>
      (report?.data ?? []).map((row) => [
        `${row.employeeCode ? `${row.employeeCode} · ` : ''}${row.fullName ?? ''}`,
        row.department ?? '',
        row.leaveName,
        row.fromDate === row.toDate ? formatDate(row.fromDate) : `${formatDate(row.fromDate)} - ${formatDate(row.toDate)}`,
        dayCount(row.days),
        row.status,
        row.reason ?? '',
        row.decidedByName ?? '',
      ]),
    [report]
  );

  const byStatus = report?.summary.byStatus ?? {};

  return (
    <HrReportShell
      title="Leave Report"
      description="Leave applications in a date range, by type, status and department."
      icon={CalendarOff}
      fileName="leave-report"
      orientation="landscape"
      meta={[
        ['Period', `${formatDate(from)} to ${formatDate(to)}`],
        ['Status', status || 'All'],
        ['Department', department || 'All'],
        ['Applications', String(rows.length)],
      ]}
      resetKey={report}
      loading={loading}
      error={error}
      emptyText="No leave applications in this period."
      stats={[
        { label: 'Applications', value: String(report?.summary.total ?? 0), tone: 'primary' },
        { label: 'Approved days', value: dayCount(report?.summary.approvedDays ?? 0), tone: 'success' },
        { label: 'Pending', value: String(byStatus.Pending ?? 0), tone: 'warning' },
        { label: 'Rejected', value: String(byStatus.Rejected ?? 0) },
      ]}
      columns={[
        { header: 'Employee' },
        { header: 'Department' },
        { header: 'Leave Type' },
        { header: 'Dates' },
        { header: 'Days', align: 'right' },
        { header: 'Status' },
        { header: 'Reason' },
        { header: 'Decided By' },
      ]}
      rows={rows}
      filters={
        <>
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lr-from">From</label>
            <input id="lr-from" type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="col-xl-2 col-md-4 col-6">
            <label className="form-label" htmlFor="lr-to">To</label>
            <input id="lr-to" type="date" className="form-control" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <BranchDepartmentFilters branches={branches} departments={departments} branchId={branchId} department={department} onBranch={setBranchId} onDepartment={setDepartment} col="col-xl-2 col-md-4 col-sm-6" />
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="lr-type">Leave Type</label>
            <select id="lr-type" className="form-select" value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
              <option value="">All types</option>
              {types.map((type) => (
                <option key={type.leaveTypeID} value={type.leaveTypeID}>{type.leaveName}</option>
              ))}
            </select>
          </div>
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="lr-status">Status</label>
            <select id="lr-status" className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {LEAVE_STATUSES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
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
