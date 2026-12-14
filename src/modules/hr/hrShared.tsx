/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the hr shared for the HR modules.
 */
import { FileDown, FileSpreadsheet } from 'lucide-react';
import type { ReactNode } from 'react';
import { exportReportExcel, exportReportPdf, type ReportExportInput } from '../reports/enrollments/reportExport';

/* Export the money and format date from the report shared */
export { money, formatDate } from '../reports/enrollments/reportShared';

/* Export the branch department filters, local today, month label, use attendance lookups */
export {
  BranchDepartmentFilters,
  localToday,
  monthLabel,
  useAttendanceLookups,
} from './attendance/attendanceShared';

/* Create the leave base */
export const LEAVE_BASE = '/hr/leave-management';
export const PAYROLL_BASE = '/hr/payroll';

/* Create the leave type entry */
export const LEAVE_TYPE_ENTRY = `${LEAVE_BASE}/leave-type-entry`;

/* Create the leave type list */
export const LEAVE_TYPE_LIST = `${LEAVE_BASE}/leave-type-list`;
export const LEAVE_APPLICATION = `${LEAVE_BASE}/leave-application`;

/* Create the leave application list */
export const LEAVE_APPLICATION_LIST = `${LEAVE_BASE}/leave-application-list`;

/* Create the leave approval */
export const LEAVE_APPROVAL = `${LEAVE_BASE}/leave-approval`;
export const LEAVE_REGISTER = `${LEAVE_BASE}/leave-register`;

/* Create the salary structure */
export const SALARY_STRUCTURE = `${PAYROLL_BASE}/salary-structure`;

/* Create the salary structure list */
export const SALARY_STRUCTURE_LIST = `${PAYROLL_BASE}/salary-structure-list`;

/* Create the salary processing */
export const SALARY_PROCESSING = `${PAYROLL_BASE}/salary-processing`;

/* Create the salary processing list */
export const SALARY_PROCESSING_LIST = `${PAYROLL_BASE}/salary-processing-list`;

/* Create the salary payment */
export const SALARY_PAYMENT = `${PAYROLL_BASE}/salary-payment`;

/* Create the salary payment list */
export const SALARY_PAYMENT_LIST = `${PAYROLL_BASE}/salary-payment-list`;
export const PAYSLIP = `${PAYROLL_BASE}/payslip`;

/* Create the tone */
const TONE: Record<string, string> = {
  Pending: 'late',
  Approved: 'present',
  Rejected: 'absent',
  Cancelled: 'off',
  Paid: 'present',
  Unpaid: 'late',
  Active: 'present',
  Inactive: 'off',
  Configured: 'present',
  'Not configured': 'late',
  'On Notice': 'half',
  Terminated: 'absent',
  Resigned: 'off',
};

/* Create the status pill */
export function StatusPill({ status }: { status: string | null | undefined }) {
  if (!status) return <span className="att-badge att-badge--none">—</span>;
  return <span className={`att-badge att-badge--${TONE[status] ?? 'none'}`}>{status}</span>;
}

/* Month `YYYY-MM` as "Dec 2026" for table cells. */
export const shortMonth = (month: string) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(year, index - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

/* Create the day count */
export const dayCount = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

/* Create the employee label */
export const employeeLabel = (employee: { fullName: string | null; employeeCode: string | null }) =>
  `${employee.employeeCode ? `${employee.employeeCode} · ` : ''}${employee.fullName ?? 'Employee'}`;

/* Create the employee cell */
export function EmployeeCell({
  fullName,
  employeeCode,
  userID,
  sub,
}: {
  fullName: string | null;
  employeeCode: string | null;
  userID: number;
  sub?: ReactNode;
}) {
  return (
    <>
      <span className="fw-semibold">{fullName || '—'}</span>
      <span className="sec-sub">
        <span className="sec-code">{employeeCode || `ID-${userID}`}</span>
        {sub ? <> · {sub}</> : null}
      </span>
    </>
  );
}

/* Create the export buttons */
export function ExportButtons({
  disabled,
  onExport,
}: {
  disabled: boolean;
  onExport: (kind: 'pdf' | 'excel') => void;
}) {
  return (
    <div className="sec-toolbar-actions">
      <button type="button" className="btn btn-outline-success rpt-btn" disabled={disabled} onClick={() => onExport('excel')}>
        <FileSpreadsheet size={15} />
        Excel
      </button>
      <button type="button" className="btn btn-outline-danger rpt-btn" disabled={disabled} onClick={() => onExport('pdf')}>
        <FileDown size={15} />
        PDF
      </button>
    </div>
  );
}

/* Create the run export */
export const runExport = (kind: 'pdf' | 'excel', input: ReportExportInput) => {
  if (kind === 'pdf') exportReportPdf(input);
  else exportReportExcel(input);
};

/* Create the form section */
export function FormSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="hr-form-section">
      <header>
        <h3>{title}</h3>
        {hint ? <p>{hint}</p> : null}
      </header>
      {children}
    </section>
  );
}
