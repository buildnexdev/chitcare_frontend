/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the payroll service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const PAYMENT_MODES = ['Bank Transfer', 'Cash', 'Cheque', 'UPI'] as const;

/*
 * This function is used to define the SalaryStructure type.
*/
export type SalaryStructure = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  employeeStatus: string | null;
  basicSalary: number;
  hra: number;
  allowances: number;
  grossSalary: number;
  pfDeduction: number;
  esiDeduction: number;
  otherDeductions: number;
  netSalary: number;
  salaryPaymentMode: string | null;
  salaryEffectiveDate: string | null;
  configured: boolean;
};

/*
 * This function is used to define the StructurePayload type.
*/
export type StructurePayload = {
  basicSalary: number | string;
  hra: number | string;
  allowances: number | string;
  pfDeduction: number | string;
  esiDeduction: number | string;
  otherDeductions: number | string;
  salaryPaymentMode: string;
  salaryEffectiveDate: string;
};

/*
 * This function is used to define the StructuresResult type.
*/
export type StructuresResult = {
  page: number;
  pageSize: number;
  total: number;
  counts: { configured: number; notConfigured: number };
  data: SalaryStructure[];
};

/*
 * This function is used to define the PreviewLine type.
*/
export type PreviewLine = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  department: string | null;
  designation: string | null;
  workingDays: number;
  payableDays: number;
  lossOfPayDays: number;
  basicSalary: number;
  hra: number;
  allowances: number;
  grossSalary: number;
  pfDeduction: number;
  esiDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  unmarkedDays: number;
};

/*
 * This function is used to define the Totals type.
*/
export type Totals = { employees: number; totalGross: number; totalDeductions: number; totalNet: number };

/*
 * This function is used to define the PreviewResult type.
*/
export type PreviewResult = {
  month: string;
  branchId: number | null;
  daysInMonth: number;
  processingID: number | null;
  withoutStructure: number;
  totals: Totals;
  data: PreviewLine[];
};

/*
 * This function is used to define the ProcessingRun type.
*/
export type ProcessingRun = {
  processingID: number;
  payMonth: string;
  branchID: number | null;
  branchName: string;
  employees: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  remarks: string | null;
  processedOn: string | null;
  processedByName: string | null;
  paidCount: number;
  paidAmount: number;
};

/*
 * This function is used to define the SalaryLine type.
*/
export type SalaryLine = {
  lineID: number;
  processingID: number;
  userID: number;
  payMonth: string;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  workingDays: number;
  payableDays: number;
  basicSalary: number;
  hra: number;
  allowances: number;
  grossSalary: number;
  pfDeduction: number;
  esiDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  paymentStatus: 'Paid' | 'Unpaid';
  paidOn: string | null;
  paymentMode: string | null;
  paymentReference: string | null;
};

/*
 * This function is used to define the PaymentsResult type.
*/
export type PaymentsResult = {
  page: number;
  pageSize: number;
  total: number;
  summary: { paidCount: number; paidAmount: number; unpaidCount: number; unpaidAmount: number };
  data: SalaryLine[];
};

/*
 * This function is used to define the Payslip type.
*/
export type Payslip = SalaryLine & { joiningDate: string | null; processingBranch: string };

/*
 * This function is used to define the clean type.
*/
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const payrollApi = {
  lookups: () =>
    api
      .get('/payroll/lookups')
      .then((response) => unwrapApiData<{ paymentModes: string[]; departments: string[] }>(response.data)),

  structures: (params: Record<string, string | number | undefined>) =>
    api.get('/payroll/structures', { params: clean(params) }).then((r) => unwrapApiData<StructuresResult>(r.data)),
  structure: (userID: number) =>
    api.get(`/payroll/structures/${userID}`).then((r) => unwrapApiData<SalaryStructure>(r.data)),
  saveStructure: (userID: number, payload: StructurePayload) =>
    api.put(`/payroll/structures/${userID}`, payload).then((r) => unwrapApiData(r.data)),

  preview: (month: string, branchId?: string) =>
    api.get('/payroll/preview', { params: clean({ month, branchId }) }).then((r) => unwrapApiData<PreviewResult>(r.data)),
  process: (payload: { month: string; branchId?: string; remarks?: string }) =>
    api.post('/payroll/process', payload).then((r) => unwrapApiData<{ processingID: number }>(r.data)),

  runs: (params: Record<string, string | number | undefined>) =>
    api
      .get('/payroll/processing', { params: clean(params) })
      .then((r) => unwrapApiData<{ page: number; pageSize: number; total: number; data: ProcessingRun[] }>(r.data)),
  runLines: (id: number) =>
    api.get(`/payroll/processing/${id}`).then((r) => unwrapApiData<{ data: SalaryLine[] }>(r.data)),
  deleteRun: (id: number) => api.delete(`/payroll/processing/${id}`).then((r) => unwrapApiData(r.data)),

  payments: (params: Record<string, string | number | undefined>) =>
    api.get('/payroll/payments', { params: clean(params) }).then((r) => unwrapApiData<PaymentsResult>(r.data)),
  pay: (payload: { lineIDs: number[]; paidOn: string; paymentMode: string; paymentReference: string }) =>
    api.post('/payroll/payments/pay', payload).then((r) => unwrapApiData(r.data)),
  revert: (lineIDs: number[]) => api.post('/payroll/payments/revert', { lineIDs }).then((r) => unwrapApiData(r.data)),

  payslipEmployees: (month: string) =>
    api
      .get('/payroll/payslip/employees', { params: { month } })
      .then((r) =>
        unwrapApiData<{
          month: string;
          data: Array<{ userID: number; employeeCode: string | null; fullName: string | null; department: string | null }>;
        }>(r.data)
      ),
  payslip: (month: string, userId: number) =>
    api.get('/payroll/payslip', { params: { month, userId } }).then((r) => unwrapApiData<Payslip>(r.data)),
};
