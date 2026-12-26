/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the payslip page for the hr payroll.
 */
import { ChevronLeft, ChevronRight, Printer, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePermissions } from '../../../permissions/PermissionContext';
import { LoadingSpinner, PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { payrollApi, type Payslip } from '../../../services/payrollService';
import { ReportCard } from '../../reports/enrollments/reportShared';
import { dayCount, formatDate, localToday, money, monthLabel } from '../hrShared';
import '../../../styles/employee-list.css';
import '../../../styles/security.css';
import '../../../styles/attendance.css';
import '../../../styles/hr-modules.css';

/*
 * This function is used to define the Option type.
*/
type Option = { userID: number; employeeCode: string | null; fullName: string | null; department: string | null };

/*
 * This function is used to define the shiftMonth type.
*/
const shiftMonth = (month: string, by: number) => {
  const [year, index] = month.split('-').map(Number);
  const date = new Date(year, index - 1 + by, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

/*
 * This function is used to define the PayslipPage type.
*/
export default function PayslipPage() {
  const { can } = usePermissions();
  const canPrint = can('/hr/payroll/payslip', 'view');
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-\d{2}$/.test(params.get('month') ?? '') ? (params.get('month') as string) : localToday().slice(0, 7);
  const userId = Number(params.get('userId')) || 0;
  const [options, setOptions] = useState<Option[]>([]);
  const [slip, setSlip] = useState<Payslip | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (next: { month?: string; userId?: number }) => {
    const merged = { month, userId: userId || undefined, ...next };
    setParams(
      Object.fromEntries(Object.entries(merged).filter(([, value]) => value)) as Record<string, string>
    );
  };

  useEffect(() => {
    payrollApi
      .payslipEmployees(month)
      .then((result) => setOptions(result.data))
      .catch(() => setOptions([]));
  }, [month]);

  useEffect(() => {
    setSlip(null);
    setError(null);
    if (!userId) return;
    setLoading(true);
    payrollApi
      .payslip(month, userId)
      .then(setSlip)
      .catch((err: unknown) => setError(getApiMessage(err, 'Unable to load the payslip.')))
      .finally(() => setLoading(false));
  }, [month, userId]);

  const earnings: Array<[string, number]> = slip
    ? [
        ['Basic Salary', slip.basicSalary],
        ['HRA', slip.hra],
        ['Other Allowances', slip.allowances],
      ]
    : [];
  const deductions: Array<[string, number]> = slip
    ? [
        ['Provident Fund', slip.pfDeduction],
        ['ESI', slip.esiDeduction],
        ['Other Deductions', slip.otherDeductions],
      ]
    : [];

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Payslip"
        description="Pick a month and employee to view or print the payslip."
        icon={Receipt}
        actions={
          canPrint ? (
          <button type="button" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={!slip} onClick={() => window.print()}>
            <Printer size={15} />
            Print
          </button>
          ) : null
        }
      />
      <ReportCard title="Select Payslip" icon={Receipt}>
        <div className="row g-2 align-items-end hr-filters">
          <div className="col-xl-3 col-md-4 col-12">
            <label className="form-label">Month</label>
            <div className="att-month-nav">
              <button type="button" className="btn btn-light rpt-btn" aria-label="Previous month" onClick={() => update({ month: shiftMonth(month, -1), userId: 0 })}>
                <ChevronLeft size={15} />
              </button>
              <input type="month" className="form-control" value={month} onChange={(e) => e.target.value && update({ month: e.target.value, userId: 0 })} aria-label="Payslip month" />
              <button type="button" className="btn btn-light rpt-btn" aria-label="Next month" onClick={() => update({ month: shiftMonth(month, 1), userId: 0 })}>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
          <div className="col-xl-5 col-md-8 col-12">
            <label className="form-label" htmlFor="ps-emp">Employee</label>
            <select id="ps-emp" className="form-select" value={userId || ''} onChange={(e) => update({ userId: Number(e.target.value) || 0 })}>
              <option value="">{options.length ? 'Select employee' : 'No salary processed for this month'}</option>
              {options.map((option) => (
                <option key={option.userID} value={option.userID}>
                  {option.employeeCode ? `${option.employeeCode} · ` : ''}{option.fullName}{option.department ? ` — ${option.department}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error ? <div className="alert alert-danger py-2 mt-2">{error}</div> : null}
      </ReportCard>

      {loading ? <LoadingSpinner label="Loading payslip…" /> : null}

      {slip ? (
        <article className="hr-payslip" aria-label="Payslip">
          <header className="hr-payslip-head">
            <div>
              <h3>Payslip</h3>
              <p>{monthLabel(slip.payMonth)}</p>
            </div>
            <span className={`att-badge att-badge--${slip.paymentStatus === 'Paid' ? 'present' : 'late'}`}>{slip.paymentStatus}</span>
          </header>

          <dl className="hr-payslip-meta">
            <div><dt>Employee</dt><dd>{slip.fullName}</dd></div>
            <div><dt>Employee code</dt><dd>{slip.employeeCode || `ID-${slip.userID}`}</dd></div>
            <div><dt>Designation</dt><dd>{slip.designation || '—'}</dd></div>
            <div><dt>Department</dt><dd>{slip.department || '—'}</dd></div>
            <div><dt>Branch</dt><dd>{slip.branchName || slip.processingBranch}</dd></div>
            <div><dt>Date of joining</dt><dd>{slip.joiningDate ? formatDate(slip.joiningDate) : '—'}</dd></div>
            <div><dt>Days in month</dt><dd>{dayCount(slip.workingDays)}</dd></div>
            <div><dt>Payable days</dt><dd>{dayCount(slip.payableDays)}</dd></div>
          </dl>

          <div className="hr-payslip-grid">
            <table>
              <thead>
                <tr><th className="is-center">S.No</th><th>Earnings</th><th className="text-end">Amount</th></tr>
              </thead>
              <tbody>
                {earnings.map(([label, amount], index) => (
                  <tr key={label}><td className="is-center">{index + 1}</td><td>{label}</td><td className="text-end">{money(amount)}</td></tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={2}>Gross Earnings</td><td className="text-end">{money(slip.grossSalary)}</td></tr>
              </tfoot>
            </table>
            <table>
              <thead>
                <tr><th className="is-center">S.No</th><th>Deductions</th><th className="text-end">Amount</th></tr>
              </thead>
              <tbody>
                {deductions.map(([label, amount], index) => (
                  <tr key={label}><td className="is-center">{index + 1}</td><td>{label}</td><td className="text-end">{money(amount)}</td></tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={2}>Total Deductions</td><td className="text-end">{money(slip.totalDeductions)}</td></tr>
              </tfoot>
            </table>
          </div>

          <div className="hr-payslip-net">
            <span>Net Pay</span>
            <strong>{money(slip.netSalary)}</strong>
          </div>

          <p className="hr-payslip-foot">
            {slip.paymentStatus === 'Paid'
              ? `Paid on ${formatDate(slip.paidOn)} by ${slip.paymentMode ?? '—'}${slip.paymentReference ? ` (Ref: ${slip.paymentReference})` : ''}.`
              : 'Payment pending.'}{' '}
            This is a system generated payslip.
          </p>
        </article>
      ) : null}
    </div>
  );
}
