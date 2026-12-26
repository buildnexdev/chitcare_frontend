/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the service for the access user management.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the AccessUserRecord type.
*/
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
  role?: string | null;
  roleId?: number | null;
  roleName?: string | null;
  imagePath?: string;
  signaturePath?: string;
  fingerprintAuth?: boolean;
};

/*
 * This function is used to define the AccessUserFormValues type.
*/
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

/*
 * This function is used to define the emptyAccessUserForm type.
*/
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

/*
 * This function is used to define the accessUserApi type.
*/
export const accessUserApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; roleId?: string; status?: string } = {}) =>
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
          roles: Array<{ roleId: number; roleCode: string; roleName: string }>;
        }>(response.data)
    ),

  get: (userId: number) =>
    api.get(`/access-users/${userId}`).then((response) => unwrapApiData<AccessUserRecord>(response.data)),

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

  remove: (userId: number) =>
    api.delete(`/access-users/${userId}`).then((response) => unwrapApiData(response.data)),

  resetPassword: (userId: number, password?: string) =>
    api
      .post(`/access-users/${userId}/reset-password`, { password })
      .then((response) => unwrapApiData(response.data)),
};
