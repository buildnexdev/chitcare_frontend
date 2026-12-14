/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee report page for the hr reports.
 */
import { Search, UsersRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getApiMessage } from '../../../services/apiEnvelope';
import { hrReportApi, type EmployeeReport } from '../../../services/hrReportService';
import { SecuritySearch } from '../../userAccess/securityShared';
import { BranchDepartmentFilters, formatDate, useAttendanceLookups } from '../hrShared';
import HrReportShell from './HrReportShell';

const STATUSES = ['Active', 'Inactive', 'On Notice', 'Resigned', 'Terminated'];

/*
 * This function is used to define the EmployeeReportPage type.
*/
export default function EmployeeReportPage() {
  const { branches, departments } = useAttendanceLookups();
  const [branchId, setBranchId] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [report, setReport] = useState<EmployeeReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    hrReportApi
      .employees({ branchId, department, status, search: applied })
      .then((result) => alive && setReport(result))
      .catch((err: unknown) => {
        if (!alive) return;
        setError(getApiMessage(err, 'Unable to load the employee report.'));
        setReport(null);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [branchId, department, status, applied]);

  const rows = useMemo(
    () =>
      (report?.data ?? []).map((row) => [
        row.employeeCode ?? '',
        row.fullName ?? '',
        row.gender ?? '',
        row.phone ?? '',
        row.branchName ?? '',
        row.department ?? '',
        row.designation ?? '',
        row.employmentType ?? '',
        row.joiningDate ? formatDate(row.joiningDate) : '',
        row.employeeStatus,
      ]),
    [report]
  );

  const topDepartments = Object.entries(report?.summary.byDepartment ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <HrReportShell
      title="Employee Report"
      description="Employee master list with department, designation and employment status."
      icon={UsersRound}
      fileName="employee-report"
      orientation="landscape"
      meta={[
        ['Branch', branches.find((b) => String(b.branchID) === branchId)?.branchName ?? 'All'],
        ['Department', department || 'All'],
        ['Status', status || 'All'],
        ['Total', String(rows.length)],
      ]}
      resetKey={report}
      loading={loading}
      error={error}
      emptyText="No employees match the filters."
      stats={[
        { label: 'Employees', value: String(report?.summary.total ?? 0), tone: 'primary' },
        ...Object.entries(report?.summary.byStatus ?? {}).map(([label, count]) => ({
          label,
          value: String(count),
          tone: label === 'Active' ? ('success' as const) : ('default' as const),
        })),
        ...topDepartments.map(([label, count]) => ({ label, value: String(count) })),
      ]}
      columns={[
        { header: 'Code' },
        { header: 'Employee' },
        { header: 'Gender' },
        { header: 'Phone' },
        { header: 'Branch' },
        { header: 'Department' },
        { header: 'Designation' },
        { header: 'Type' },
        { header: 'Joined' },
        { header: 'Status' },
      ]}
      rows={rows}
      filters={
        <>
          <BranchDepartmentFilters branches={branches} departments={departments} branchId={branchId} department={department} onBranch={setBranchId} onDepartment={setDepartment} col="col-xl-2 col-md-4 col-sm-6" />
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="er-status">Status</label>
            <select id="er-status" className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="col-xl-3 col-md-6 col-12">
            <label className="form-label">Search</label>
            <SecuritySearch value={search} placeholder="Name, code or designation…" onChange={setSearch} onSubmit={() => setApplied(search.trim())} />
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
