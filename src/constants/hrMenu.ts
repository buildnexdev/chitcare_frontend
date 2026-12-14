/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr menu for the constants.
 */
/*
 * This function is used to define the HrMenuItem type.
*/
export type HrMenuItem = {
  to: string;
  label: string;
  description: string;
};

export const hrMenuItems: HrMenuItem[] = [
  {
    to: '/hr/dashboard',
    label: 'HR Dashboard',
    description: 'Employee statistics, attendance, leave and HR overview',
  },
  {
    to: '/hr/employees',
    label: 'Employee Management',
    description: 'Employee list, profile, add and edit employee',
  },
  {
    to: '/hr/departments',
    label: 'Departments',
    description: 'Manage departments and teams',
  },
  {
    to: '/hr/designations',
    label: 'Designations',
    description: 'Job titles and designation hierarchy',
  },
  {
    to: '/hr/attendance',
    label: 'Attendance Management',
    description: 'Daily attendance, check-in, check-out and corrections',
  },
  {
    to: '/hr/shifts',
    label: 'Shift Management',
    description: 'Work shifts, weekly offs and shift assignments',
  },
  {
    to: '/hr/leave',
    label: 'Leave Management',
    description: 'Leave types, applications, approvals and balances',
  },
  {
    to: '/hr/holidays',
    label: 'Holiday Management',
    description: 'Company holidays and holiday calendar',
  },
  {
    to: '/hr/payroll',
    label: 'Payroll Management',
    description: 'Salary structures, monthly payroll and payslips',
  },
  {
    to: '/hr/advances',
    label: 'Advances & Deductions',
    description: 'Employee advances, recoveries and deductions',
  },
  {
    to: '/hr/documents',
    label: 'Employee Documents',
    description: 'KYC, certificates, agreements and other documents',
  },
  {
    to: '/hr/performance',
    label: 'Performance Management',
    description: 'Reviews, goals and employee performance',
  },
  {
    to: '/hr/reports',
    label: 'HR Reports',
    description: 'Attendance, leave, payroll and employee reports',
  },
  {
    to: '/hr/settings',
    label: 'HR Settings',
    description: 'Leave policies, attendance rules and HR configurations',
  },
];
