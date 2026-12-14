/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the leave service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'] as const;

/*
 * This function is used to define the LeaveStatus type.
*/
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

/*
 * This function is used to define the LeaveType type.
*/
export type LeaveType = {
  leaveTypeID: number;
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  isPaid: boolean;
  carryForward: boolean;
  description: string | null;
  isActive: boolean;
  usedCount: number;
};

/*
 * This function is used to define the LeaveTypePayload type.
*/
export type LeaveTypePayload = {
  leaveCode: string;
  leaveName: string;
  annualQuota: number | string;
  isPaid: boolean;
  carryForward: boolean;
  description: string;
};

/*
 * This function is used to define the LeaveEmployee type.
*/
export type LeaveEmployee = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  department: string | null;
  branchName: string | null;
};

/*
 * This function is used to define the LeaveApplication type.
*/
export type LeaveApplication = {
  leaveApplicationID: number;
  userID: number;
  leaveTypeID: number;
  fromDate: string;
  toDate: string;
  halfDay: boolean;
  days: number;
  reason: string | null;
  status: LeaveStatus;
  decidedAt: string | null;
  decisionRemarks: string | null;
  decidedByName: string | null;
  appliedOn: string | null;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  leaveCode: string;
  leaveName: string;
  isPaid: boolean;
};

/*
 * This function is used to define the ApplicationPayload type.
*/
export type ApplicationPayload = {
  userID: number | '';
  leaveTypeID: number | '';
  fromDate: string;
  toDate: string;
  halfDay: boolean;
  reason: string;
};

/*
 * This function is used to define the ApplicationsResult type.
*/
export type ApplicationsResult = {
  page: number;
  pageSize: number;
  total: number;
  allTotal: number;
  counts: Record<LeaveStatus, number>;
  data: LeaveApplication[];
};

/*
 * This function is used to define the LeaveBalance type.
*/
export type LeaveBalance = {
  year: number;
  quota: number;
  taken: number;
  pending: number;
  balance: number | null;
};

/*
 * This function is used to define the RegisterBalance type.
*/
export type RegisterBalance = { quota: number; taken: number; pending: number; balance: number | null };

/*
 * This function is used to define the RegisterRow type.
*/
export type RegisterRow = {
  userID: number;
  employeeCode: string | null;
  fullName: string | null;
  branchName: string | null;
  department: string | null;
  designation: string | null;
  balances: Record<string, RegisterBalance>;
  totalTaken: number;
};

/*
 * This function is used to define the RegisterResult type.
*/
export type RegisterResult = {
  year: number;
  leaveTypes: LeaveType[];
  data: RegisterRow[];
  summary: { employees: number; totalTaken: number };
};

/*
 * This function is used to define the clean type.
*/
const clean = (params: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const leaveApi = {
  lookups: () =>
    api.get('/leave/lookups').then((response) =>
      unwrapApiData<{
        leaveTypes: LeaveType[];
        employees: LeaveEmployee[];
        departments: string[];
      }>(response.data)
    ),

  types: (params: { search?: string; status?: string; page?: number; pageSize?: number }) =>
    api
      .get('/leave/types', { params: clean(params) })
      .then((response) => unwrapApiData<{ page: number; pageSize: number; total: number; data: LeaveType[] }>(response.data)),
  type: (id: number) => api.get(`/leave/types/${id}`).then((response) => unwrapApiData<LeaveType>(response.data)),
  createType: (payload: LeaveTypePayload) => api.post('/leave/types', payload).then((r) => unwrapApiData(r.data)),
  updateType: (id: number, payload: LeaveTypePayload) =>
    api.put(`/leave/types/${id}`, payload).then((r) => unwrapApiData(r.data)),
  toggleType: (id: number) => api.patch(`/leave/types/${id}/status`).then((r) => unwrapApiData(r.data)),
  deleteType: (id: number) => api.delete(`/leave/types/${id}`).then((r) => unwrapApiData(r.data)),

  applications: (
    params: Record<string, string | number | undefined> & { page?: number; pageSize?: number }
  ) =>
    api
      .get('/leave/applications', { params: clean(params) })
      .then((response) => unwrapApiData<ApplicationsResult>(response.data)),
  application: (id: number) =>
    api.get(`/leave/applications/${id}`).then((response) => unwrapApiData<LeaveApplication>(response.data)),
  balance: (params: { userId: number; leaveTypeId: number; year: number; excludeId?: number }) =>
    api.get('/leave/balance', { params: clean(params) }).then((response) => unwrapApiData<LeaveBalance>(response.data)),
  createApplication: (payload: ApplicationPayload) =>
    api.post('/leave/applications', payload).then((r) => unwrapApiData(r.data)),
  updateApplication: (id: number, payload: ApplicationPayload) =>
    api.put(`/leave/applications/${id}`, payload).then((r) => unwrapApiData(r.data)),
  cancelApplication: (id: number) => api.patch(`/leave/applications/${id}/cancel`).then((r) => unwrapApiData(r.data)),
  decide: (id: number, decision: 'Approved' | 'Rejected', remarks: string) =>
    api.patch(`/leave/applications/${id}/decision`, { decision, remarks }).then((r) => unwrapApiData(r.data)),

  register: (params: { year: number; branchId?: string; department?: string; search?: string }) =>
    api.get('/leave/register', { params: clean(params) }).then((response) => unwrapApiData<RegisterResult>(response.data)),
};
