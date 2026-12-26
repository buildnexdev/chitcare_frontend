/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the salary processing page for the hr payroll.
 */
import { Calculator, ChevronLeft, ChevronRight, List, PlayCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { PageHeader, showNotification } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { payrollApi, type PreviewResult } from '../../../services/payrollService';
import { ReportCard, ReportStat, ReportTableState } from '../../reports/enrollments/reportShared';
import {
  dayCount,
  EmployeeCell,
  localToday,
  money,
  monthLabel,
  SALARY_PAYMENT,
  SALARY_PROCESSING_LIST,
  useAttendanceLookups,
} from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the shiftMonth type.
*/
const shiftMonth = (month: string, by: number) => {
  const [year, index] = month.split('-').map(Number);
  const date = new Date(year, index - 1 + by, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

/*
 * This function is used to define the SalaryProcessingPage type.
*/
export default function SalaryProcessingPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const canSave = can('/hr/payroll/salary-processing', 'add');
  const { branches } = useAttendanceLookups();
  const [month, setMonth] = useState(localToday().slice(0, 7));
  const [branchId, setBranchId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPreview(await payrollApi.preview(month, branchId));
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to calculate the salary preview.'));
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, [month, branchId]);

  useEffect(() => {
    void load();
  }, [load]);

  const process = async () => {
    if (!preview || preview.data.length === 0) return;
    if (!window.confirm(`Process salary for ${monthLabel(month)} (${preview.totals.employees} employees, net ${money(preview.totals.totalNet)})?`)) return;
    setProcessing(true);
    setError(null);
    try {
      await payrollApi.process({ month, branchId, remarks: remarks.trim() });
      showNotification('Salary processing', `Salary for ${monthLabel(month)} processed.`, 'success');
      navigate(SALARY_PAYMENT);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to process the salary.'));
    } finally {
      setProcessing(false);
    }
  };

  const data = preview?.data ?? [];
  const unmarked = data.filter((row) => row.unmarkedDays > 0).length;
  const alreadyDone = Boolean(preview?.processingID);

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Salary Processing"
        description="Calculate the month's salary from attendance and approved leave, then lock it for payment."
        icon={Calculator}
        actions={
          <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(SALARY_PROCESSING_LIST)}>
            <List size={15} />
            Processing List
          </button>
        }
      />
      <ReportCard title={`Salary — ${monthLabel(month)}`} subtitle="Payable days = days in month − absences − half-day loss − unpaid leave." icon={Calculator}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-2 align-items-end hr-filters">
          <div className="col-xl-3 col-md-4 col-12">
            <label className="form-label">Month</label>
            <div className="att-month-nav">
              <button type="button" className="btn btn-light rpt-btn" aria-label="Previous month" onClick={() => setMonth((value) => shiftMonth(value, -1))}>
                <ChevronLeft size={15} />
              </button>
              <input type="month" className="form-control" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Salary month" />
              <button type="button" className="btn btn-light rpt-btn" aria-label="Next month" onClick={() => setMonth((value) => shiftMonth(value, 1))}>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
          <div className="col-xl-3 col-md-4 col-sm-6">
            <label className="form-label" htmlFor="sp-branch">Branch</label>
            <select id="sp-branch" className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.branchID} value={String(branch.branchID)}>{branch.branchName}</option>
              ))}
            </select>
          </div>
          <div className="col-xl-4 col-md-6 col-12">
            <label className="form-label" htmlFor="sp-remarks">Remarks</label>
            <input id="sp-remarks" className="form-control" maxLength={255} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional" />
          </div>
        </div>

        {alreadyDone ? (
          <div className="alert alert-warning py-2">
            Salary for this month{branchId ? ' and branch' : ''} is already processed. Delete the run from the Processing List to recalculate.
          </div>
        ) : null}
        {preview && preview.withoutStructure > 0 ? (
          <div className="alert alert-info py-2">
            {preview.withoutStructure} employee(s) have no salary structure and are excluded. Set them up in Salary Structure.
          </div>
        ) : null}
        {unmarked > 0 ? (
          <div className="alert alert-info py-2">
            {unmarked} employee(s) have unmarked attendance days up to today; those days are treated as payable.
          </div>
        ) : null}

        {preview ? (
          <div className="rpt-stats">
            <ReportStat label="Employees" value={String(preview.totals.employees)} tone="primary" />
            <ReportStat label="Gross" value={money(preview.totals.totalGross)} />
            <ReportStat label="Deductions" value={money(preview.totals.totalDeductions)} tone="warning" />
            <ReportStat label="Net payable" value={money(preview.totals.totalNet)} tone="success" />
          </div>
        ) : null}

        <div className="rpt-table-wrap">
          <table className="table rpt-table align-middle text-nowrap">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Employee</th>
                <th className="text-end">Days</th>
                <th className="text-end">Payable</th>
                <th className="text-end">LOP</th>
                <th className="text-end">Gross</th>
                <th className="text-end">Deductions</th>
                <th className="text-end">Net</th>
              </tr>
            </thead>
            <tbody>
              <ReportTableState colSpan={8} loading={loading} empty={data.length === 0} emptyText="No employees with a salary structure for this selection." />
              {!loading
                ? data.map((row, index) => (
                    <tr key={row.userID}>
                      <td>{index + 1}</td>
                      <td><EmployeeCell fullName={row.fullName} employeeCode={row.employeeCode} userID={row.userID} sub={row.department} /></td>
                      <td className="text-end">{dayCount(row.workingDays)}</td>
                      <td className="text-end">{dayCount(row.payableDays)}</td>
                      <td className={`text-end${row.lossOfPayDays > 0 ? ' text-danger fw-semibold' : ''}`}>{dayCount(row.lossOfPayDays)}</td>
                      <td className="text-end">{money(row.grossSalary)}</td>
                      <td className="text-end">{money(row.totalDeductions)}</td>
                      <td className="text-end fw-semibold">{money(row.netSalary)}</td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
        <div className="sec-form-actions">
          {canSave ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={processing || loading || data.length === 0 || alreadyDone} onClick={() => void process()}>
            {processing ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <PlayCircle size={15} />}
            Process Salary
          </button>
          ) : null}
        </div>
      </ReportCard>
    </div>
  );
}
