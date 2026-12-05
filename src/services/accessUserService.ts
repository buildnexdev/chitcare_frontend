import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AccessUserRecord = {
  userId: number;
  employeeName: string;
  username: string;
  email: string;
  mobileNumber: string;
  employeeId: string;
  department: string;
  designation: string;
  defaultBranchId: number | null;
  defaultBranchName: string | null;
  status: 'Active' | 'Inactive';
};

export type AccessUserFormValues = {
  employeeName: string;
  username: string;
  email: string;
  mobileNumber: string;
  password: string;
  employeeId: string;
  department: string;
  designation: string;
  defaultBranchId: string;
  status: 'Active' | 'Inactive';
};

export const emptyAccessUserForm = (): AccessUserFormValues => ({
  employeeName: '',
  username: '',
  email: '',
  mobileNumber: '',
  password: '',
  employeeId: '',
  department: '',
  designation: '',
  defaultBranchId: '',
  status: 'Active',
});

export const accessUserApi = {
  list: (options: { page?: number; pageSize?: number; search?: string } = {}) =>
    api.get('/access-users', { params: options }).then(
      (response) =>
        unwrapApiData<{
          data: AccessUserRecord[];
          page: number;
          pageSize: number;
          total: number;
        }>(response.data)
    ),

  lookups: () =>
    api.get('/access-users/lookups').then(
      (response) =>
        unwrapApiData<{
          branches: Array<{ branchId: number; branchCode: string; branchName: string }>;
          departments: Array<{ departmentId: number; departmentName: string }>;
          designations: Array<{ designationId: number; designationName: string }>;
        }>(response.data)
    ),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/access-users', payload)
      .then((response) => unwrapApiData<{ userId: number }>(response.data)),

  update: (userId: number, payload: Record<string, unknown>) =>
    api
      .put(`/access-users/${userId}`, payload)
      .then((response) => unwrapApiData<{ userId: number }>(response.data)),

  activate: (userId: number) =>
    api.patch(`/access-users/${userId}/activate`).then((response) => unwrapApiData(response.data)),

  deactivate: (userId: number) =>
    api
      .patch(`/access-users/${userId}/deactivate`)
      .then((response) => unwrapApiData(response.data)),

  resetPassword: (userId: number, password?: string) =>
    api
      .post(`/access-users/${userId}/reset-password`, { password })
      .then((response) => unwrapApiData(response.data)),
};
