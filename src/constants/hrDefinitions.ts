/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the hr definitions for the constants.
 */
import type { HrResource } from '../lib/hrApi';

/*
 * This function is used to define the FieldDefinition type.
*/
export type FieldDefinition = {
  key: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'email' | 'select' | 'textarea' | 'time';
  required?: boolean;
  options?: string[];
};

/*
 * This function is used to define the ResourceDefinition type.
*/
export type ResourceDefinition = {
  resource: HrResource;
  title: string;
  singular: string;
  description: string;
  columns: Array<{ key: string; label: string }>;
  fields: FieldDefinition[];
};

export const hrDefinitions: Record<string, ResourceDefinition> = {
  employees: {
    resource: 'employees',
    title: 'Employee Management',
    singular: 'Employee',
    description: 'Employee list, profile, add and edit employee',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'name', label: 'Name' },
      { key: 'department', label: 'Department' },
      { key: 'designation', label: 'Designation' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeCode', label: 'Employee code' },
      { key: 'name', label: 'Full name', required: true },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone' },
      { key: 'department', label: 'Department', required: true },
      { key: 'designation', label: 'Designation', required: true },
      { key: 'joiningDate', label: 'Joining date', type: 'date', required: true },
      {
        key: 'employmentType',
        label: 'Employment type',
        type: 'select',
        options: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Active', 'Inactive', 'Probation', 'On Leave', 'Resigned'],
      },
    ],
  },
  departments: {
    resource: 'departments',
    title: 'Departments',
    singular: 'Department',
    description: 'Manage departments and teams',
    columns: [
      { key: 'name', label: 'Department' },
      { key: 'head', label: 'Head' },
      { key: 'costCenter', label: 'Cost center' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'name', label: 'Department name', required: true },
      { key: 'head', label: 'Department head' },
      { key: 'costCenter', label: 'Cost center' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
  },
  designations: {
    resource: 'designations',
    title: 'Designations',
    singular: 'Designation',
    description: 'Job titles and designation hierarchy',
    columns: [
      { key: 'name', label: 'Designation' },
      { key: 'department', label: 'Department' },
      { key: 'level', label: 'Level' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'name', label: 'Designation', required: true },
      { key: 'department', label: 'Department', required: true },
      { key: 'reportsTo', label: 'Reports to' },
      { key: 'level', label: 'Level' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
  },
  attendance: {
    resource: 'attendance',
    title: 'Attendance Management',
    singular: 'Attendance',
    description: 'Daily attendance, check-in, check-out and corrections',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'date', label: 'Date' },
      { key: 'checkIn', label: 'Check in' },
      { key: 'checkOut', label: 'Check out' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'checkIn', label: 'Check in', type: 'time' },
      { key: 'checkOut', label: 'Check out', type: 'time' },
      { key: 'hours', label: 'Hours', type: 'number' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        required: true,
        options: ['Present', 'Absent', 'Half Day', 'Leave', 'Late', 'Week Off', 'Holiday'],
      },
      { key: 'remarks', label: 'Remarks', type: 'textarea' },
    ],
  },
  shifts: {
    resource: 'shifts',
    title: 'Shift Management',
    singular: 'Shift',
    description: 'Work shifts, weekly offs and shift assignments',
    columns: [
      { key: 'name', label: 'Shift' },
      { key: 'startTime', label: 'Start' },
      { key: 'endTime', label: 'End' },
      { key: 'weeklyOff', label: 'Weekly off' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'name', label: 'Shift name', required: true },
      { key: 'startTime', label: 'Start time', type: 'time', required: true },
      { key: 'endTime', label: 'End time', type: 'time', required: true },
      { key: 'workingDays', label: 'Working days' },
      { key: 'weeklyOff', label: 'Weekly off' },
      { key: 'graceMinutes', label: 'Grace minutes', type: 'number' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
  },
  leaves: {
    resource: 'leaves',
    title: 'Leave Management',
    singular: 'Leave',
    description: 'Leave types, applications, approvals and balances',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'type', label: 'Type' },
      { key: 'startDate', label: 'From' },
      { key: 'endDate', label: 'To' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      {
        key: 'type',
        label: 'Leave type',
        type: 'select',
        required: true,
        options: ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Unpaid Leave', 'Maternity Leave'],
      },
      { key: 'startDate', label: 'Start date', type: 'date', required: true },
      { key: 'endDate', label: 'End date', type: 'date', required: true },
      { key: 'days', label: 'Days', type: 'number' },
      { key: 'reason', label: 'Reason', type: 'textarea' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      },
    ],
  },
  holidays: {
    resource: 'holidays',
    title: 'Holiday Management',
    singular: 'Holiday',
    description: 'Company holidays and holiday calendar',
    columns: [
      { key: 'name', label: 'Holiday' },
      { key: 'date', label: 'Date' },
      { key: 'type', label: 'Type' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'name', label: 'Holiday name', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: ['National', 'Festival', 'Company', 'Optional'],
      },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
  },
  payroll: {
    resource: 'payroll',
    title: 'Payroll Management',
    singular: 'Payroll',
    description: 'Salary structures, monthly payroll and payslips',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'periodMonth', label: 'Period' },
      { key: 'baseSalary', label: 'Basic' },
      { key: 'netPay', label: 'Net pay' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      { key: 'periodMonth', label: 'Period (YYYY-MM)', required: true },
      { key: 'baseSalary', label: 'Basic salary', type: 'number', required: true },
      { key: 'allowances', label: 'Allowances', type: 'number' },
      { key: 'deductions', label: 'Deductions', type: 'number' },
      { key: 'netPay', label: 'Net pay', type: 'number' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Draft', 'Approved', 'Paid'],
      },
    ],
  },
  advances: {
    resource: 'advances',
    title: 'Advances & Deductions',
    singular: 'Advance / Deduction',
    description: 'Employee advances, recoveries and deductions',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'type', label: 'Type' },
      { key: 'amount', label: 'Amount' },
      { key: 'date', label: 'Date' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        required: true,
        options: ['Advance', 'Deduction', 'Recovery'],
      },
      { key: 'amount', label: 'Amount', type: 'number', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'remarks', label: 'Remarks', type: 'textarea' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Pending', 'Approved', 'Recovered', 'Cancelled'],
      },
    ],
  },
  documents: {
    resource: 'documents',
    title: 'Employee Documents',
    singular: 'Document',
    description: 'KYC, certificates, agreements and other documents',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'documentType', label: 'Type' },
      { key: 'documentName', label: 'Name' },
      { key: 'expiryDate', label: 'Expiry' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      {
        key: 'documentType',
        label: 'Document type',
        type: 'select',
        required: true,
        options: ['KYC', 'Certificate', 'Agreement', 'ID Proof', 'Other'],
      },
      { key: 'documentName', label: 'Document name', required: true },
      { key: 'documentNumber', label: 'Document number' },
      { key: 'expiryDate', label: 'Expiry date', type: 'date' },
      { key: 'remarks', label: 'Remarks', type: 'textarea' },
      { key: 'status', label: 'Status', type: 'select', options: ['Valid', 'Expired', 'Pending'] },
    ],
  },
  performance: {
    resource: 'performance',
    title: 'Performance Management',
    singular: 'Review',
    description: 'Reviews, goals and employee performance',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'reviewPeriod', label: 'Period' },
      { key: 'rating', label: 'Rating' },
      { key: 'reviewer', label: 'Reviewer' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'employeeName', label: 'Employee name', required: true },
      { key: 'reviewPeriod', label: 'Review period', required: true },
      { key: 'rating', label: 'Rating (1-5)', type: 'number', required: true },
      { key: 'goals', label: 'Goals', type: 'textarea' },
      { key: 'comments', label: 'Comments', type: 'textarea' },
      { key: 'reviewer', label: 'Reviewer' },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Draft', 'Submitted', 'Completed'],
      },
    ],
  },
  settings: {
    resource: 'settings',
    title: 'HR Settings',
    singular: 'Setting',
    description: 'Leave policies, attendance rules and HR configurations',
    columns: [
      { key: 'key', label: 'Key' },
      { key: 'value', label: 'Value' },
      { key: 'category', label: 'Category' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'key', label: 'Setting key', required: true },
      { key: 'value', label: 'Value', required: true },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: ['Leave', 'Attendance', 'Payroll', 'General'],
      },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
    ],
  },
};

export const routeToResource: Record<string, keyof typeof hrDefinitions | 'dashboard' | 'reports'> = {
  '/hr/dashboard': 'dashboard',
  '/hr/employees': 'employees',
  '/hr/departments': 'departments',
  '/hr/designations': 'designations',
  '/hr/attendance': 'attendance',
  '/hr/shifts': 'shifts',
  '/hr/leave': 'leaves',
  '/hr/holidays': 'holidays',
  '/hr/payroll': 'payroll',
  '/hr/advances': 'advances',
  '/hr/documents': 'documents',
  '/hr/performance': 'performance',
  '/hr/reports': 'reports',
  '/hr/settings': 'settings',
};
