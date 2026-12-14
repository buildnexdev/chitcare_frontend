/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the salary report page for the HR modules.
 */
import { IndianRupee, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getApiMessage } from '../../../services/apiEnvelope';
import { hrReportApi, type SalaryReport } from '../../../services/hrReportService';
import { SecuritySearch } from '../../userAccess/securityShared';
import { BranchDepartmentFilters, dayCount, formatDate, localToday, money, monthLabel, useAttendanceLookups } from '../hrShared';
import HrReportShell from './HrReportShell';

/* Create the salary report page */
export default function SalaryReportPage() {
  /* Create the branches and departments */
  const { branches, departments } = useAttendanceLookups();
  const [month, setMonth] = useState(localToday().slice(0, 7));

  /* Create the branch id */
  const [branchId, setBranchId] = useState('');
  /* Create the department */
  const [department, setDepartment] = useState('');
  /* Create the payment status */
  const [paymentStatus, setPaymentStatus] = useState('');
  /* Create the search */
  const [search, setSearch] = useState('');
  /* Create the applied */
  const [applied, setApplied] = useState('');
  /* Create the report */
  const [report, setReport] = useState<SalaryReport | null>(null);
  /* Create the loading */
  const [loading, setLoading] = useState(true);
  /* Create the error */
  const [error, setError] = useState<string | null>(null);

  /* Create the use effect */

  useEffect(() => {
    if (!month) return;
    let alive = true;
    setLoading(true);
    setError(null);
    hrReportApi
      .salary({ month, branchId, department, paymentStatus, search: applied })
      .then((result) => alive && setReport(result))
      .catch((err: unknown) => {
        if (!alive) return;
        setError(getApiMessage(err, 'Unable to load the salary report.'));
        setReport(null);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [month, branchId, department, paymentStatus, applied]);

  /* Create the rows */
  const rows = useMemo(
    () =>
      (report?.data ?? []).map((row) => [
        `${row.employeeCode ? `${row.employeeCode} · ` : ''}${row.fullName ?? ''}`,
        row.department ?? '',
        row.designation ?? '',
        dayCount(row.payableDays),
        money(row.grossSalary),
        money(row.totalDeductions),
        money(row.netSalary),
        row.paymentStatus,
        row.paidOn ? formatDate(row.paidOn) : '',
        row.paymentMode ?? '',
      ]),
    [report]
  );

  /* Create the summary */
  const summary = report?.summary;
  /* Create the footer */
  const footer = summary
    ? ['Total', '', '', '', money(summary.totalGross), money(summary.totalDeductions), money(summary.totalNet), '', '', '']
    : undefined;

  /* Create the return */
  return (
    <HrReportShell
      title="Salary Report"
      description="Month-wise salary statement with payment status."
      icon={IndianRupee}
      fileName={`salary-report-${month}`}
      orientation="landscape"
      meta={[
        ['Month', month ? monthLabel(month) : ''],
        ['Branch', branches.find((b) => String(b.branchID) === branchId)?.branchName ?? 'All'],
        ['Department', department || 'All'],
        ['Payment', paymentStatus || 'All'],
      ]}
      resetKey={report}
      loading={loading}
      error={error}
      emptyText="No salary processed for this month."
      stats={[
        { label: 'Employees', value: String(summary?.employees ?? 0), tone: 'primary' },
        { label: 'Gross', value: money(summary?.totalGross ?? 0) },
        { label: 'Deductions', value: money(summary?.totalDeductions ?? 0), tone: 'warning' },
        { label: 'Net', value: money(summary?.totalNet ?? 0), tone: 'success' },
        { label: 'Paid', value: money(summary?.paidNet ?? 0) },
        { label: 'Unpaid', value: money(summary?.unpaidNet ?? 0), tone: 'warning' },
      ]}
      columns={[
        { header: 'Employee' },
        { header: 'Department' },
        { header: 'Designation' },
        { header: 'Payable Days', align: 'right' },
        { header: 'Gross', align: 'right' },
        { header: 'Deductions', align: 'right' },
        { header: 'Net', align: 'right' },
        { header: 'Status' },
        { header: 'Paid On' },
        { header: 'Mode' },
      ]}
      rows={rows}
      footer={footer}
      filters={
        <>
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="sr-month">Month</label>
            <input id="sr-month" type="month" className="form-control" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
          <BranchDepartmentFilters branches={branches} departments={departments} branchId={branchId} department={department} onBranch={setBranchId} onDepartment={setDepartment} col="col-xl-2 col-md-4 col-sm-6" />
          <div className="col-xl-2 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="sr-status">Payment</label>
            <select id="sr-status" className="form-select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="">All</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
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
