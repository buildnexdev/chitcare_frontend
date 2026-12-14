/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file is used to create the hr report service for the HR modules.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/* Create the employee report row */
export type EmployeeReportRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  employmentType: string | null;
  joiningDate: string | null;
  employeeStatus: string;
};

/* Create the employee report */
export type EmployeeReport = {
  summary: { total: number; byStatus: Record<string, number>; byDepartment: Record<string, number> };
  data: EmployeeReportRow[];
};

/* Create the attendance report row */
export type AttendanceReportRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  counts: Record<string, number>;
  marked: number;
  workHours: number;
  attendancePercent: number | null;
};

/* Create the attendance report */
export type AttendanceReport = {
  from: string;
  to: string;
  summary: { employees: number; totals: Record<string, number> };
  data: AttendanceReportRow[];
};

/* Create the leave report row */
export type LeaveReportRow = {
  leaveApplicationID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  leaveCode: string;
  leaveName: string;
  fromDate: string;
  toDate: string;
  halfDay: boolean;
  days: number;
  status: string;
  reason: string | null;
  appliedOn: string | null;
  decidedByName: string | null;
};

/* Create the leave report */
export type LeaveReport = {
  from: string;
  to: string;
  summary: {
    total: number;
    approvedDays: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
  };
  data: LeaveReportRow[];
};

/* Create the salary report row */
export type SalaryReportRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  workingDays: number;
  payableDays: number;
  grossSalary: number;
  totalDeductions: number;
  netSalary: number;
  paymentStatus: string;
  paidOn: string | null;
  paymentMode: string | null;
};

/* Create the salary report */
export type SalaryReport = {
  month: string;
  summary: {
    employees: number;
    totalGross: number;
    totalDeductions: number;
    totalNet: number;
    paidNet: number;
    unpaidNet: number;
  };
  data: SalaryReportRow[];
};

/* Clean the parameters */
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

/* Create the parameters type */
type Params = Record<string, string | number | undefined>;

/* Create the hr report api */
export const hrReportApi = {
  /* Get the employees for the hr report */
  employees: (params: Params) =>
    api.get('/hr-reports/employees', { params: clean(params) }).then((r) => unwrapApiData<EmployeeReport>(r.data)),

  /* Get the attendance for the hr report */
  attendance: (params: Params) =>
    api.get('/hr-reports/attendance', { params: clean(params) }).then((r) => unwrapApiData<AttendanceReport>(r.data)),

  /* Get the leave for the hr report */
  leave: (params: Params) =>
    api.get('/hr-reports/leave', { params: clean(params) }).then((r) => unwrapApiData<LeaveReport>(r.data)),
  
  /* Get the salary for the hr report */
  salary: (params: Params) =>
    api.get('/hr-reports/salary', { params: clean(params) }).then((r) => unwrapApiData<SalaryReport>(r.data)),
};
