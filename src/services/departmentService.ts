/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the department service for the services.
 */
import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

/*
 * This function is used to define the DepartmentStatus type.
*/
export type DepartmentStatus = 'Active' | 'Inactive';

/*
 * This function is used to define the DepartmentRecord type.
*/
export type DepartmentRecord = {
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  shortName: string | null;
  branchId: number;
  branchName: string | null;
  branchCode: string | null;
  departmentHeadId: number | null;
  departmentHeadName: string | null;
  description: string | null;
  status: DepartmentStatus;
  employeeCount: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number | null;
};

/*
 * This function is used to define the DepartmentFormValues type.
*/
export type DepartmentFormValues = {
  departmentCode: string;
  departmentName: string;
  shortName: string;
  branchId: string;
  departmentHeadId: string;
  description: string;
  status: DepartmentStatus;
};

/*
 * This function is used to define the emptyDepartmentForm type.
*/
export const emptyDepartmentForm = (): DepartmentFormValues => ({
  departmentCode: '',
  departmentName: '',
  shortName: '',
  branchId: '',
  departmentHeadId: '',
  description: '',
  status: 'Active',
});

export const departmentApi = {
  list: (options: { page?: number; pageSize?: number; search?: string; status?: string } = {}) =>
    api
      .get('/departments', { params: options })
      .then(
        (response) =>
          unwrapApiData<{
            data: DepartmentRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(response.data)
      ),

  nextCode: () =>
    api.get('/departments/next-code').then((response) => unwrapApiData<{ code: string }>(response.data)),

  get: (departmentId: number) =>
    api
      .get(`/departments/${departmentId}`)
      .then((response) => unwrapApiData<DepartmentRecord>(response.data)),

  create: (payload: Record<string, unknown>) =>
    api
      .post('/departments', payload)
      .then((response) => unwrapApiData<{ departmentId: number }>(response.data)),

  update: (departmentId: number, payload: Record<string, unknown>) =>
    api
      .put(`/departments/${departmentId}`, payload)
      .then((response) => unwrapApiData<{ departmentId: number }>(response.data)),

  deactivate: (departmentId: number) =>
    api
      .patch(`/departments/${departmentId}/deactivate`)
      .then((response) =>
        unwrapApiData<{ departmentId: number; status: DepartmentStatus }>(response.data)
      ),

  remove: (departmentId: number) =>
    api
      .delete(`/departments/${departmentId}`)
      .then((response) => unwrapApiData(response.data)),
};
